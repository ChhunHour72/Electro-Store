import json

from app.main import SEED_FILE

PRODUCT = {
    "sku": "TEST-CABLE",
    "name": "Test USB-C Cable",
    "brand": "Test",
    "category": "cables",
    "price": "9.50",
    "stock": 3,
}


def create(client, **overrides):
    response = client.post("/products", json={**PRODUCT, **overrides})
    assert response.status_code == 201, response.text
    return response.json()


def stock_of(client, product_id):
    return client.get(f"/products/{product_id}").json()["stock"]


def test_catalogue_is_seeded_on_first_start(client):
    products = client.get("/products").json()

    assert len(products) == len(json.loads(SEED_FILE.read_text()))


def test_filter_by_category_and_search(client):
    laptops = client.get("/products", params={"category": "laptops"}).json()
    sony = client.get("/products", params={"q": "sony"}).json()

    assert laptops and all(p["category"] == "laptops" for p in laptops)
    assert [p["brand"] for p in sony] == ["Sony"]


def test_duplicate_sku_is_rejected(client):
    create(client)

    assert client.post("/products", json=PRODUCT).status_code == 409


def test_negative_price_is_rejected(client):
    assert client.post("/products", json={**PRODUCT, "price": "-1"}).status_code == 422


def test_reserve_takes_stock(client):
    product = create(client)

    response = client.post(f"/products/{product['id']}/reserve", json={"quantity": 2})

    assert response.status_code == 200
    assert response.json()["stock"] == 1
    assert stock_of(client, product["id"]) == 1


def test_reserving_more_than_stock_is_409_and_takes_nothing(client):
    product = create(client)

    response = client.post(f"/products/{product['id']}/reserve", json={"quantity": 4})

    assert response.status_code == 409
    assert "Only 3" in response.json()["detail"]
    assert stock_of(client, product["id"]) == 3


def test_reserving_exactly_the_remaining_stock_is_allowed(client):
    product = create(client)

    assert (
        client.post(f"/products/{product['id']}/reserve", json={"quantity": 3}).status_code == 200
    )
    assert stock_of(client, product["id"]) == 0


def test_release_returns_stock(client):
    product = create(client)
    client.post(f"/products/{product['id']}/reserve", json={"quantity": 2})

    client.post(f"/products/{product['id']}/release", json={"quantity": 2})

    assert stock_of(client, product["id"]) == 3


def test_zero_quantity_is_rejected(client):
    product = create(client)

    response = client.post(f"/products/{product['id']}/reserve", json={"quantity": 0})

    assert response.status_code == 422


def test_unknown_product_is_404(client):
    assert client.get("/products/999").status_code == 404
    assert client.post("/products/999/reserve", json={"quantity": 1}).status_code == 404
