"""Wiring every service gets: request ids, access logs, error handling, /health and /metrics."""

import logging
import os
import time
import uuid

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from prometheus_fastapi_instrumentator import Instrumentator
from sqlalchemy import text
from sqlalchemy.engine import Engine

from .logs import configure_logging, request_id_var

REQUEST_ID_HEADER = "X-Request-ID"
_QUIET_PATHS = {"/health", "/metrics"}

access_log = logging.getLogger("access")


def setup_service(app: FastAPI, service: str, engine: Engine) -> None:
    configure_logging(service, os.environ.get("LOG_LEVEL", "INFO"))

    @app.middleware("http")
    async def request_context(request: Request, call_next) -> Response:
        request_id = request.headers.get(REQUEST_ID_HEADER) or uuid.uuid4().hex
        token = request_id_var.set(request_id)
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            access_log.exception(
                "unhandled error", extra={"method": request.method, "path": request.url.path}
            )
            response = JSONResponse(
                {"detail": "Internal server error", "request_id": request_id}, status_code=500
            )
        response.headers[REQUEST_ID_HEADER] = request_id
        if request.url.path not in _QUIET_PATHS:
            status = response.status_code
            level = (
                logging.ERROR
                if status >= 500
                else logging.WARNING
                if status >= 400
                else logging.INFO
            )
            access_log.log(
                level,
                "%s %s %s",
                request.method,
                request.url.path,
                status,
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status": status,
                    "duration_ms": round((time.perf_counter() - start) * 1000, 1),
                },
            )
        request_id_var.reset(token)
        return response

    @app.get("/health", include_in_schema=False)
    def health() -> JSONResponse:
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
        except Exception as exc:
            logging.getLogger("health").error("database check failed", extra={"error": repr(exc)})
            return JSONResponse({"status": "down", "database": "unreachable"}, status_code=503)
        return JSONResponse({"status": "ok", "service": service})

    Instrumentator(
        should_group_status_codes=False, excluded_handlers=list(_QUIET_PATHS)
    ).instrument(app).expose(app, include_in_schema=False)
