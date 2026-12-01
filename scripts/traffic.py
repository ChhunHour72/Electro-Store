"""Generate shop traffic so the Grafana dashboard has something to show.

    python scripts/traffic.py                       # against http://localhost:8080
    python scripts/traffic.py http://<server>:8080  # against the deployed app

Places normal orders plus some that fail on purpose (out of stock, unknown user),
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


def call(method: str, path: str, body: dict | None = None) -> tuple[int, dict | list, str]:
    request_id = uuid.uuid4().hex
    request = urllib.request.Request(
        BASE + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json", "X-Request-ID": request_id},
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.load(response), request_id
    except urllib.error.HTTPError as error:
        return error.code, json.load(error), request_id


def main() -> None:
    status, users, _ = call("GET", "/users")
    if not users:
        status, user, _ = call(
            "POST",
            "/users",
            {"name": "Traffic Bot", "email": f"bot-{uuid.uuid4().hex[:6]}@example.com"},
        )
        users = [user]
    user_id = users[0]["id"]

    for i in range(1, 61):
        _, products, _ = call("GET", "/products")
        in_stock = [p for p in products if p["stock"] > 0]
        roll = random.random()
        if roll < 0.15:
            scenario, body = (
                "unknown user",
                {"user_id": 999999, "items": [{"product_id": 1, "quantity": 1}]},
            )
        elif roll < 0.30:
            product = min(products, key=lambda p: p["stock"])
            scenario = "out of stock"
            body = {
                "user_id": user_id,
                "items": [{"product_id": product["id"], "quantity": product["stock"] + 1}],
            }
        elif in_stock:
            product = random.choice(in_stock)
            scenario, body = (
                "normal",
                {"user_id": user_id, "items": [{"product_id": product["id"], "quantity": 1}]},
            )
        else:
            print("Everything is sold out. Restart the stack to reseed.")
            return

        status, response, request_id = call("POST", "/orders", body)
        detail = response.get("detail", "") if isinstance(response, dict) else ""
        print(
            f"{i:>2} {scenario:<13} -> {status}  {detail}"
            + (f"  request_id={request_id}" if status >= 400 else "")
        )
        time.sleep(0.5)


if __name__ == "__main__":
    main()
