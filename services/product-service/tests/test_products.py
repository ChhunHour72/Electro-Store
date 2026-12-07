import json

from app.main import SEED_FILE
from ecom_common.auth import SERVICE_TOKEN_HEADER, create_access_token, get_service_token

PRODUCT = {
    "sku": "TEST-CABLE",
    "name": "Test USB-C Cable",
    "brand": "Test",
    "category": "cables",
    "price": "9.50",
    "stock": 3,
}

ADMIN_HEADERS = {"Authorization": f"Bearer {create_access_token(1, 'admin@test.local', 'admin')}"}
CUSTOMER_HEADERS = {
    "Authorization": f"Bearer {create_access_token(2, 'cust@test.local', 'customer')}"
}
SERVICE_HEADERS = {SERVICE_TOKEN_HEADER: get_service_token()}


def create(client, **overrides):
    response = client.post("/products", json={**PRODUCT, **overrides}, headers=ADMIN_HEADERS)
    assert response.status_code == 201, response.text
    return response.json()


def stock_state(client, product_id):
    body = client.get(f"/products/{product_id}").json()
    return body["stock"], body["reserved_stock"]


def test_catalogue_is_seeded_on_first_start(client):
    products = client.get("/products").json()

    assert len(products) == len(json.loads(SEED_FILE.read_text()))
    assert all(p["reserved_stock"] == 0 for p in products)
    assert all(p["url_image"] for p in products)


def test_edit_product_patch_and_put(client):
    first = create(client, url_image="https://example.com/cable.jpg")
    second = create(client, sku="TEST-CABLE-2", url_image="   ")
    assert first["url_image"] == "https://example.com/cable.jpg"
    assert second["url_image"] is None

    # Auth required
    assert client.patch(f"/products/{first['id']}", json={"name": "Nope"}).status_code == 401
    assert (
        client.patch(
            f"/products/{first['id']}",
            json={"name": "Nope"},
            headers=CUSTOMER_HEADERS,
        ).status_code
        == 403
    )

    # Partial PATCH updates selected fields and preserves others
    patched = client.patch(
        f"/products/{first['id']}",
        json={
            "name": "Braided USB-C Cable 2m",
            "price": "14.99",
            "stock": 12,
            "url_image": "https://example.com/braided.jpg",
        },
        headers=ADMIN_HEADERS,
    )
    assert patched.status_code == 200
    body = patched.json()
    assert body["name"] == "Braided USB-C Cable 2m"
    assert body["brand"] == "Test"
    assert body["price"] == "14.99"
    assert body["stock"] == 12
    assert body["url_image"] == "https://example.com/braided.jpg"

    # Duplicate SKU conflict on edit
    dup = client.patch(
        f"/products/{first['id']}",
        json={"sku": second["sku"]},
        headers=ADMIN_HEADERS,
    )
    assert dup.status_code == 409

    # Full PUT replaces fields and allows clearing url_image
    replaced = client.put(
        f"/products/{first['id']}",
        json={
            "sku": "TEST-CABLE-V2",
            "name": "Pro USB-C Cable",
            "brand": "Anker",
            "category": "chargers",
            "price": "19.99",
            "stock": 25,
            "url_image": "",
        },
        headers=ADMIN_HEADERS,
    )
    assert replaced.status_code == 200
    replaced_body = replaced.json()
    assert replaced_body["sku"] == "TEST-CABLE-V2"
    assert replaced_body["brand"] == "Anker"
    assert replaced_body["category"] == "chargers"
    assert replaced_body["stock"] == 25
    assert replaced_body["url_image"] is None

    # Unknown product and invalid values
    assert (
        client.patch("/products/999", json={"name": "Ghost"}, headers=ADMIN_HEADERS).status_code
        == 404
    )
    assert (
        client.patch(
            f"/products/{first['id']}", json={"price": "-5"}, headers=ADMIN_HEADERS
        ).status_code
        == 422
    )


def test_filter_by_category_and_search(client):
    laptops = client.get("/products", params={"category": "laptops"}).json()
    sony = client.get("/products", params={"q": "sony"}).json()

    assert laptops and all(p["category"] == "laptops" for p in laptops)
    assert [p["brand"] for p in sony] == ["Sony"]


def test_create_product_requires_admin(client):
    assert client.post("/products", json=PRODUCT).status_code == 401
    assert client.post("/products", json=PRODUCT, headers=CUSTOMER_HEADERS).status_code == 403


def test_duplicate_sku_is_rejected(client):
    create(client)

    assert client.post("/products", json=PRODUCT, headers=ADMIN_HEADERS).status_code == 409


def test_negative_price_is_rejected(client):
    assert (
        client.post("/products", json={**PRODUCT, "price": "-1"}, headers=ADMIN_HEADERS).status_code
        == 422
    )


def test_reserve_and_release_require_admin_or_service(client):
    product = create(client)

    assert (
        client.post(f"/products/{product['id']}/reserve", json={"quantity": 1}).status_code == 401
    )
    assert (
        client.post(
            f"/products/{product['id']}/reserve", json={"quantity": 1}, headers=CUSTOMER_HEADERS
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/products/{product['id']}/reserve", json={"quantity": 1}, headers=SERVICE_HEADERS
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/products/{product['id']}/release", json={"quantity": 1}, headers=CUSTOMER_HEADERS
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/products/{product['id']}/release", json={"quantity": 1}, headers=ADMIN_HEADERS
        ).status_code
        == 200
    )


def test_reserve_moves_stock_to_reserved_stock(client):
    product = create(client)

    response = client.post(
        f"/products/{product['id']}/reserve", json={"quantity": 2}, headers=ADMIN_HEADERS
    )

    assert response.status_code == 200
    assert response.json()["stock"] == 1
    assert response.json()["reserved_stock"] == 2
    assert stock_state(client, product["id"]) == (1, 2)


def test_reserving_more_than_stock_is_409_and_takes_nothing(client):
    product = create(client)

    response = client.post(
        f"/products/{product['id']}/reserve", json={"quantity": 4}, headers=ADMIN_HEADERS
    )

    assert response.status_code == 409
    assert "Only 3" in response.json()["detail"]
    assert stock_state(client, product["id"]) == (3, 0)


def test_reserving_exactly_the_remaining_stock_is_allowed(client):
    product = create(client)

    assert (
        client.post(
            f"/products/{product['id']}/reserve", json={"quantity": 3}, headers=ADMIN_HEADERS
        ).status_code
        == 200
    )
    assert stock_state(client, product["id"]) == (0, 3)


def test_release_returns_reserved_stock_and_blocks_over_release(client):
    product = create(client)
    client.post(f"/products/{product['id']}/reserve", json={"quantity": 2}, headers=ADMIN_HEADERS)

    over_release = client.post(
        f"/products/{product['id']}/release", json={"quantity": 3}, headers=ADMIN_HEADERS
    )
    assert over_release.status_code == 409
    assert stock_state(client, product["id"]) == (1, 2)

    ok_release = client.post(
        f"/products/{product['id']}/release", json={"quantity": 2}, headers=ADMIN_HEADERS
    )
    assert ok_release.status_code == 200
    assert stock_state(client, product["id"]) == (3, 0)


def test_zero_quantity_is_rejected(client):
    product = create(client)

    response = client.post(
        f"/products/{product['id']}/reserve", json={"quantity": 0}, headers=ADMIN_HEADERS
    )

    assert response.status_code == 422


def test_unknown_product_is_404(client):
    assert client.get("/products/999").status_code == 404
    assert (
        client.post(
            "/products/999/reserve", json={"quantity": 1}, headers=ADMIN_HEADERS
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/products/999/release", json={"quantity": 1}, headers=ADMIN_HEADERS
        ).status_code
        == 404
    )
