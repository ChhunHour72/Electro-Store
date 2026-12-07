"""Generate shop traffic so the Grafana dashboard has something to show.

    python scripts/traffic.py                       # against http://localhost:8080
    python scripts/traffic.py http://<server>:8080  # against the deployed app

Places normal orders plus some that fail on purpose (out of stock, unauthorized),
and prints the request id of each failure so it can be looked up in Loki.
Uses only the standard library.
"""

import json
import random
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080").rstrip("/") + "/api"


def call(
    method: str,
    path: str,
    body: dict | None = None,
    token: str | None = None,
) -> tuple[int, dict | list, str]:
    request_id = uuid.uuid4().hex
    headers = {"Content-Type": "application/json", "X-Request-ID": request_id}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(
        BASE + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers=headers,
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.load(response), request_id
    except urllib.error.HTTPError as error:
        return error.code, json.load(error), request_id


def main() -> None:
    email = f"bot-{uuid.uuid4().hex[:6]}@example.com"
    status, auth, _ = call(
        "POST",
        "/auth/register",
        {"name": "Traffic Bot", "email": email, "password": "bot-password-123"},
    )
    if status != 201 or not isinstance(auth, dict) or "access_token" not in auth:
        print(f"Could not register traffic bot: {status} {auth}")
        return
    token = auth["access_token"]

    for i in range(1, 61):
        _, products, _ = call("GET", "/products")
        in_stock = [p for p in products if p["stock"] > 0]
        roll = random.random()
        if roll < 0.15:
            scenario = "unauthenticated"
            body = {"items": [{"product_id": 1, "quantity": 1}]}
            req_token = None
        elif roll < 0.30:
            product = min(products, key=lambda p: p["stock"])
            scenario = "out of stock"
            body = {"items": [{"product_id": product["id"], "quantity": product["stock"] + 1}]}
            req_token = token
        elif in_stock:
            product = random.choice(in_stock)
            scenario = "normal"
            body = {"items": [{"product_id": product["id"], "quantity": 1}]}
            req_token = token
        else:
            print("Everything is sold out. Restart the stack to reseed.")
            return

        status, response, request_id = call("POST", "/orders", body, token=req_token)
        detail = response.get("detail", "") if isinstance(response, dict) else ""
        print(
            f"{i:>2} {scenario:<15} -> {status}  {detail}"
            + (f"  request_id={request_id}" if status >= 400 else "")
        )
        time.sleep(0.5)


if __name__ == "__main__":
    main()
