from ecom_common.auth import SERVICE_TOKEN_HEADER, get_service_token


def register(client, name="Dara Sok", email="dara@example.com", password="password123"):
    return client.post("/auth/register", json={"name": name, "email": email, "password": password})


def login(client, email, password):
    return client.post("/auth/login", json={"email": email, "password": password})


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def admin_headers(client) -> dict[str, str]:
    response = login(client, "admin", "admin123")
    assert response.status_code == 200, response.text
    return bearer(response.json()["access_token"])


def test_default_admin_is_seeded_and_can_login(client):
    response = login(client, "admin", "admin123")

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["role"] == "admin"
    assert "password_hash" not in body["user"]


def test_register_returns_token_and_customer_profile(client):
    response = register(client, email="  Dara@Example.com ")

    assert response.status_code == 201
    body = response.json()
    user = body["user"]
    assert user["name"] == "Dara Sok"
    assert user["email"] == "dara@example.com"
    assert user["role"] == "customer"
    assert "password_hash" not in user

    me = client.get("/users/me", headers=bearer(body["access_token"]))
    assert me.status_code == 200
    assert me.json() == user


def test_login_rejects_wrong_password(client):
    register(client)

    assert login(client, "dara@example.com", "wrong-password").status_code == 401
    assert login(client, "nobody@example.com", "password123").status_code == 401


def test_duplicate_email_is_rejected(client):
    register(client)

    response = register(client, name="Someone Else", email="DARA@example.com")

    assert response.status_code == 409
    assert len(client.get("/users", headers=admin_headers(client)).json()) == 2  # admin + dara


def test_invalid_registration_inputs_are_rejected(client):
    assert register(client, email="not-an-email").status_code == 422
    assert register(client, name="   ").status_code == 422
    assert register(client, password="123").status_code == 422


def test_list_users_requires_admin(client):
    customer_token = register(client).json()["access_token"]

    assert client.get("/users").status_code == 401
    assert client.get("/users", headers=bearer(customer_token)).status_code == 403

    response = client.get("/users", headers=admin_headers(client))
    assert response.status_code == 200
    emails = [user["email"] for user in response.json()]
    assert emails == ["admin", "dara@example.com"]


def test_get_user_enforces_ownership_and_allows_service_token(client):
    a = register(client, email="a@example.com").json()
    b = register(client, email="b@example.com").json()

    assert client.get(f"/users/{a['user']['id']}").status_code == 401
    assert (
        client.get(f"/users/{a['user']['id']}", headers=bearer(a["access_token"])).status_code
        == 200
    )
    assert (
        client.get(f"/users/{b['user']['id']}", headers=bearer(a["access_token"])).status_code
        == 403
    )
    assert (
        client.get(
            f"/users/{b['user']['id']}",
            headers={SERVICE_TOKEN_HEADER: get_service_token()},
        ).status_code
        == 200
    )
    assert (
        client.get("/users/999", headers={SERVICE_TOKEN_HEADER: get_service_token()}).status_code
        == 404
    )


def test_request_id_is_echoed_back(client):
    response = client.get(
        "/users",
        headers={**admin_headers(client), "X-Request-ID": "abc123"},
    )

    assert response.headers["X-Request-ID"] == "abc123"


def test_health_and_metrics(client):
    client.get("/users", headers=admin_headers(client))

    assert client.get("/health").json() == {"status": "ok", "service": "user-service"}
    assert 'handler="/users"' in client.get("/metrics").text
