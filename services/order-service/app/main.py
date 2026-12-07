"""Order service: checks the user, reserves stock, saves the order. Owns the `orders` database."""

import logging
import os
from contextlib import asynccontextmanager
from decimal import Decimal
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request
from prometheus_client import Counter
from sqlalchemy import select

from app.db import SessionDep, engine
from app.models import Base, Order, OrderItem
from app.schemas import OrderCreate, OrderOut
from app.upstream import Upstream, UpstreamError
from ecom_common.auth import CurrentUserDep
from ecom_common.web import setup_service

log = logging.getLogger("orders")

ORDERS_CREATED = Counter("orders_created", "Orders placed successfully")
ORDERS_FAILED = Counter("orders_failed", "Orders that could not be placed", ["reason"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    with httpx.Client(timeout=float(os.environ.get("UPSTREAM_TIMEOUT_SECONDS", "3"))) as client:
        app.state.upstream = Upstream(
            os.environ["USER_SERVICE_URL"], os.environ["PRODUCT_SERVICE_URL"], client
        )
        yield


app = FastAPI(title="Order Service", version="1.0.0", lifespan=lifespan)
setup_service(app, "order-service", engine)


def get_upstream(request: Request) -> Upstream:
    return request.app.state.upstream


UpstreamDep = Annotated[Upstream, Depends(get_upstream)]


@app.post("/orders", status_code=201, response_model=OrderOut)
def create_order(
    body: OrderCreate,
    current_user: CurrentUserDep,
    session: SessionDep,
    upstream: UpstreamDep,
) -> Order:
    user_id = current_user.user_id
    reserved: list[tuple[int, int]] = []
    try:
        upstream.get_user(user_id)
        items = []
        for line in body.items:
            product = upstream.reserve(line.product_id, line.quantity)
            reserved.append((line.product_id, line.quantity))
            items.append(
                OrderItem(
                    product_id=line.product_id,
                    product_name=product["name"],
                    unit_price=Decimal(str(product["price"])),
                    quantity=line.quantity,
                )
            )
        order = Order(
            user_id=user_id,
            status="confirmed",
            total=sum((item.unit_price * item.quantity for item in items), Decimal("0")),
            items=items,
        )
        session.add(order)
        session.commit()
    except UpstreamError as exc:
        release_all(upstream, reserved)
        ORDERS_FAILED.labels(reason=exc.reason).inc()
        log.warning(
            "order rejected: %s",
            exc.detail,
            extra={"reason": exc.reason, "user_id": user_id},
        )
        raise HTTPException(exc.status_code, exc.detail) from exc
    except Exception:
        release_all(upstream, reserved)
        ORDERS_FAILED.labels(reason="internal_error").inc()
        raise

    ORDERS_CREATED.inc()
    log.info(
        "order created",
        extra={"order_id": order.id, "user_id": order.user_id, "total": str(order.total)},
    )
    return order


def release_all(upstream: Upstream, reserved: list[tuple[int, int]]) -> None:
    for product_id, quantity in reserved:
        upstream.release(product_id, quantity)


@app.get("/orders", response_model=list[OrderOut])
def list_orders(
    current_user: CurrentUserDep, session: SessionDep, user_id: int | None = None
) -> list[Order]:
    query = select(Order).order_by(Order.id.desc())
    if current_user.role != "admin":
        query = query.where(Order.user_id == current_user.user_id)
    elif user_id is not None:
        query = query.where(Order.user_id == user_id)
    return list(session.scalars(query))


@app.get("/orders/{order_id}", response_model=OrderOut)
def get_order(order_id: int, current_user: CurrentUserDep, session: SessionDep) -> Order:
    order = session.get(Order, order_id)
    if order is None:
        raise HTTPException(404, f"Order {order_id} not found")
    if current_user.role != "admin" and order.user_id != current_user.user_id:
        raise HTTPException(403, "Not allowed to view this order")
    return order
