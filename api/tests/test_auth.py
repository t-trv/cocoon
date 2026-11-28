import pytest


def test_register_gets_user_role_and_token(client):
    r = client.post("/auth/register", json={"email": "A@x.vn", "password": "secret1", "full_name": "An"})
    assert r.status_code == 201
    assert r.json()["user"]["role"] == "user" and r.json()["user"]["email"] == "a@x.vn"


def test_register_cannot_choose_role(client):
    r = client.post("/auth/register", json={"email": "a@x.vn", "password": "secret1", "full_name": "An", "role": "admin"})
    assert r.json()["user"]["role"] == "user"


def test_duplicate_email_409(client):
    body = {"email": "a@x.vn", "password": "secret1", "full_name": "An"}
    client.post("/auth/register", json=body)
    assert client.post("/auth/register", json=body).status_code == 409


def test_login_wrong_password_401(client, make_user):
    make_user("a@x.vn")
    assert client.post("/auth/login", json={"email": "a@x.vn", "password": "nope123"}).status_code == 401


def test_me_requires_token(client, user_h):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401
    assert client.get("/auth/me", headers=user_h).json()["email"] == "u@x.vn"


def test_login_locked_after_5_failures_even_with_right_password(client, make_user):
    make_user("a@x.vn")
    bad = {"email": "a@x.vn", "password": "wrong1"}
    assert [client.post("/auth/login", json=bad).status_code for _ in range(5)] == [401] * 5
    assert client.post("/auth/login", json=bad).status_code == 429
    assert client.post("/auth/login", json={"email": "a@x.vn", "password": "secret1"}).status_code == 429


def test_lock_is_per_email(client, make_user):
    make_user("a@x.vn")
    make_user("b@x.vn")
    for _ in range(5):
        client.post("/auth/login", json={"email": "a@x.vn", "password": "wrong1"})
    assert client.post("/auth/login", json={"email": "b@x.vn", "password": "secret1"}).status_code == 200


def test_success_resets_counter(client, make_user):
    make_user("a@x.vn")
    for _ in range(4):
        client.post("/auth/login", json={"email": "a@x.vn", "password": "wrong1"})
    assert client.post("/auth/login", json={"email": "a@x.vn", "password": "secret1"}).status_code == 200
    for _ in range(4):
        assert client.post("/auth/login", json={"email": "a@x.vn", "password": "wrong1"}).status_code == 401


ADMIN_GETS = ["/admin/products", "/admin/orders", "/admin/promotions", "/admin/report", "/admin/orders-export", "/admin/subscribers"]


@pytest.mark.parametrize("path", ADMIN_GETS)
def test_admin_endpoints_roles(client, user_h, admin_h, path):
    assert client.get(path).status_code == 401
    assert client.get(path, headers=user_h).status_code == 403
    assert client.get(path, headers=admin_h).status_code == 200


def test_admin_writes_forbidden_for_user(client, user_h, make_product):
    p = make_product()
    assert client.post("/admin/products", headers=user_h, json={"name": "x", "slug": "x", "price": 1}).status_code == 403
    assert client.delete(f"/admin/products/{p.id}", headers=user_h).status_code == 403
    assert client.post("/admin/orders/1/approve", headers=user_h).status_code == 403
    assert client.delete("/admin/reviews/1", headers=user_h).status_code == 403
    assert client.post("/admin/upload", headers=user_h).status_code == 403
