import httpx

USERS = "http://users.test"
PRODUCTS = "http://products.test"


def user_exists(upstream, user_id=1):
    upstream.get(f"{USERS}/users/{user_id}").respond(
        200, json={"id": user_id, "name": "Dara", "email": "dara@example.com"}
    )


def product_in_stock(upstream, product_id, price, name="Item"):
    return upstream.post(f"{PRODUCTS}/products/{product_id}/reserve").respond(
        200, json={"id": product_id, "name": name, "price": price, "stock": 5}
    )


def release_route(upstream, product_id):
    return upstream.post(f"{PRODUCTS}/products/{product_id}/release").respond(200, json={})


def place(client, items, user_id=1):
    return client.post("/orders", json={"user_id": user_id, "items": items})


def test_order_is_priced_from_the_product_service(client, upstream):
    user_exists(upstream)
    product_in_stock(upstream, 10, "349.99", name="Headphones")
    product_in_stock(upstream, 11, "19.99", name="Charger")

    response = place(client, [{"product_id": 10, "quantity": 1}, {"product_id": 11, "quantity": 3}])

    assert response.status_code == 201, response.text
    order = response.json()
    assert order["status"] == "confirmed"
    assert order["total"] == "409.96"
    assert [i["product_name"] for i in order["items"]] == ["Headphones", "Charger"]
    assert client.get(f"/orders/{order['id']}").json()["total"] == "409.96"


def test_unknown_user_is_404_and_reserves_nothing(client, upstream):
    upstream.get(f"{USERS}/users/7").respond(404, json={"detail": "User 7 not found"})
    reserve = product_in_stock(upstream, 10, "10.00")

    response = place(client, [{"product_id": 10, "quantity": 1}], user_id=7)

    assert response.status_code == 404
    assert not reserve.called
    assert client.get("/orders").json() == []


def test_out_of_stock_releases_what_was_already_reserved(client, upstream):
    user_exists(upstream)
    product_in_stock(upstream, 10, "10.00")
    upstream.post(f"{PRODUCTS}/products/11/reserve").respond(
        409, json={"detail": "Only 1 of Charger left, 3 requested"}
    )
    release_10 = release_route(upstream, 10)

    response = place(client, [{"product_id": 10, "quantity": 2}, {"product_id": 11, "quantity": 3}])

    assert response.status_code == 409
    assert response.json()["detail"] == "Only 1 of Charger left, 3 requested"
    assert release_10.call_count == 1
    assert release_10.calls.last.request.content == b'{"quantity":2}'
    assert client.get("/orders").json() == []


def test_product_service_down_is_503(client, upstream):
    user_exists(upstream)
    upstream.post(f"{PRODUCTS}/products/10/reserve").mock(
        side_effect=httpx.ConnectError("connection refused")
    )

    response = place(client, [{"product_id": 10, "quantity": 1}])

    assert response.status_code == 503
    assert "product-service is unavailable" in response.json()["detail"]


def test_user_service_error_is_503(client, upstream):
    upstream.get(f"{USERS}/users/1").respond(500, text="boom")

    assert place(client, [{"product_id": 10, "quantity": 1}]).status_code == 503


def test_request_id_is_passed_to_other_services(client, upstream):
    user_exists(upstream)
    reserve = product_in_stock(upstream, 10, "10.00")

    client.post(
        "/orders",
        json={"user_id": 1, "items": [{"product_id": 10, "quantity": 1}]},
        headers={"X-Request-ID": "trace-me"},
    )

    assert reserve.calls.last.request.headers["X-Request-ID"] == "trace-me"


def test_same_product_twice_is_rejected(client, upstream):
    response = place(client, [{"product_id": 10, "quantity": 1}, {"product_id": 10, "quantity": 2}])

    assert response.status_code == 422


def test_orders_are_listed_per_user_newest_first(client, upstream):
    for user_id in (1, 2):
        user_exists(upstream, user_id)
    product_in_stock(upstream, 10, "5.00")
    place(client, [{"product_id": 10, "quantity": 1}], user_id=1)
    place(client, [{"product_id": 10, "quantity": 2}], user_id=2)
    place(client, [{"product_id": 10, "quantity": 3}], user_id=1)

    orders = client.get("/orders", params={"user_id": 1}).json()

    assert [o["total"] for o in orders] == ["15.00", "5.00"]


def test_failures_are_counted_by_reason(client, upstream):
    upstream.get(f"{USERS}/users/9").respond(404, json={"detail": "nope"})
    place(client, [{"product_id": 10, "quantity": 1}], user_id=9)

    metrics = client.get("/metrics").text

    assert 'orders_failed_total{reason="user_not_found"}' in metrics
