"""HTTP calls from the order service to the user and product services."""

import logging

import httpx

from ecom_common.auth import SERVICE_TOKEN_HEADER, get_service_token
from ecom_common.logs import request_id_var
from ecom_common.web import REQUEST_ID_HEADER

log = logging.getLogger("upstream")


class UpstreamError(Exception):
    """A call to another service failed. Maps to the HTTP status the order API returns."""

    status_code = 503
    reason = "upstream_unavailable"

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class UserNotFound(UpstreamError):
    status_code = 404
    reason = "user_not_found"


class ProductNotFound(UpstreamError):
    status_code = 404
    reason = "product_not_found"


class OutOfStock(UpstreamError):
    status_code = 409
    reason = "out_of_stock"


class Upstream:
    def __init__(self, users_url: str, products_url: str, client: httpx.Client) -> None:
        self.users_url = users_url.rstrip("/")
        self.products_url = products_url.rstrip("/")
        self.client = client

    def get_user(self, user_id: int) -> dict:
        response = self._call("user-service", "GET", f"{self.users_url}/users/{user_id}")
        if response.status_code == 404:
            raise UserNotFound(f"User {user_id} not found")
        return self._ok("user-service", response).json()

    def reserve(self, product_id: int, quantity: int) -> dict:
        url = f"{self.products_url}/products/{product_id}/reserve"
        response = self._call("product-service", "POST", url, json={"quantity": quantity})
        if response.status_code == 404:
            raise ProductNotFound(f"Product {product_id} not found")
        if response.status_code == 409:
            raise OutOfStock(response.json()["detail"])
        return self._ok("product-service", response).json()

    def release(self, product_id: int, quantity: int) -> None:
        """Give back stock reserved for an order that then failed."""
        url = f"{self.products_url}/products/{product_id}/release"
        try:
            self._ok(
                "product-service",
                self._call("product-service", "POST", url, json={"quantity": quantity}),
            )
        except UpstreamError:
            # Not raised: the order already failed for another reason, which the caller reports.
            # Logged at ERROR so the stuck stock shows up on the dashboard and can be fixed by hand.
            log.error(
                "stock release failed, stock must be corrected by hand",
                extra={"product_id": product_id, "quantity": quantity},
            )

    def _call(self, service: str, method: str, url: str, **kwargs) -> httpx.Response:
        headers = {
            REQUEST_ID_HEADER: request_id_var.get(),
            SERVICE_TOKEN_HEADER: get_service_token(),
        }
        try:
            return self.client.request(method, url, headers=headers, **kwargs)
        except httpx.HTTPError as exc:
            log.error(
                "%s unreachable",
                service,
                extra={"upstream": service, "url": url, "error": repr(exc)},
            )
            raise UpstreamError(f"{service} is unavailable, please try again later") from exc

    def _ok(self, service: str, response: httpx.Response) -> httpx.Response:
        if response.is_success:
            return response
        log.error(
            "%s returned %s",
            service,
            response.status_code,
            extra={
                "upstream": service,
                "status": response.status_code,
                "body": response.text[:500],
            },
        )
        raise UpstreamError(f"{service} failed, please try again later")
