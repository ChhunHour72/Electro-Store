def create(client, name="Dara Sok", email="dara@example.com"):
    return client.post("/users", json={"name": name, "email": email})


def test_create_user_returns_the_new_user(client):
    response = create(client, email="  Dara@Example.com ")

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Dara Sok"
    assert body["email"] == "dara@example.com"
    assert client.get(f"/users/{body['id']}").json() == body


def test_duplicate_email_is_rejected(client):
    create(client)

    response = create(client, name="Someone Else", email="DARA@example.com")

    assert response.status_code == 409
    assert len(client.get("/users").json()) == 1


def test_invalid_email_is_rejected(client):
    assert create(client, email="not-an-email").status_code == 422


def test_blank_name_is_rejected(client):
    assert create(client, name="   ").status_code == 422


def test_unknown_user_is_404(client):
    assert client.get("/users/999").status_code == 404


def test_users_are_listed_in_creation_order(client):
    create(client, email="a@example.com")
    create(client, email="b@example.com")

    emails = [user["email"] for user in client.get("/users").json()]

    assert emails == ["a@example.com", "b@example.com"]


def test_request_id_is_echoed_back(client):
    response = client.get("/users", headers={"X-Request-ID": "abc123"})

    assert response.headers["X-Request-ID"] == "abc123"


def test_health_and_metrics(client):
    client.get("/users")

    assert client.get("/health").json() == {"status": "ok", "service": "user-service"}
    assert 'handler="/users"' in client.get("/metrics").text
