import io
from datetime import datetime, timedelta, timezone

from app.models import Product


def order_body(product_id, qty=1):
    return {"full_name": "Khách", "phone": "0900000000", "address": "1 Đường Test", "items": [{"product_id": product_id, "quantity": qty}]}


# ---- sản phẩm
def test_public_hides_inactive_products(client, make_product):
    make_product("on")
    make_product("off", active=False)
    assert [p["slug"] for p in client.get("/products").json()] == ["on"]
    assert client.get("/products/off").status_code == 404


def test_sale_price_follows_promotion(client, make_product):
    make_product("sale", price=200_000, promo_percent=20)
    p = client.get("/products/sale").json()
    assert p["price"] == 200_000 and p["sale_price"] == 160_000


def test_admin_product_details_roundtrip(client, admin_h):
    body = {"name": "Gel", "slug": "gel", "price": 100_000, "images": ["http://x/a.jpg"],
            "details": {"tags": ["thuần chay"], "ingredients": [{"name": "Bí đao", "description": "d"}], "origin": "Việt Nam"}}
    assert client.post("/admin/products", headers=admin_h, json=body).status_code == 201
    got = client.get("/products/gel").json()
    assert got["images"] == ["http://x/a.jpg"] and got["details"]["ingredients"][0]["name"] == "Bí đao"


def test_admin_delete_hides_product(client, admin_h, make_product):
    p = make_product()
    assert client.delete(f"/admin/products/{p.id}", headers=admin_h).status_code == 204
    assert client.get("/products").json() == []


# ---- đơn hàng
def test_guest_cannot_order(client, make_product):
    p = make_product()
    assert client.post("/orders", json=order_body(p.id)).status_code == 401


def test_order_uses_server_price_and_shipping(client, user_h, make_product):
    cheap = make_product("cheap", price=50_000)
    big = make_product("big", price=200_000, promo_percent=20)
    o = client.post("/orders", headers=user_h, json=order_body(cheap.id)).json()
    assert (o["subtotal"], o["shipping_fee"], o["total"]) == (50_000, 30_000, 80_000)
    o = client.post("/orders", headers=user_h, json=order_body(big.id, 2)).json()
    assert (o["subtotal"], o["shipping_fee"]) == (320_000, 0)  # giá sau giảm, miễn ship


def test_order_payment_method(client, user_h, make_product):
    p = make_product(price=100_000)
    assert client.post("/orders", headers=user_h, json=order_body(p.id)).json()["payment_method"] == "cod"
    assert client.post("/orders", headers=user_h, json={**order_body(p.id), "payment_method": "qr"}).json()["payment_method"] == "qr"
    assert client.post("/orders", headers=user_h, json={**order_body(p.id), "payment_method": "momo"}).status_code == 422


def test_order_rejects_inactive_product_and_bad_quantity(client, user_h, make_product):
    off = make_product("off", active=False)
    assert client.post("/orders", headers=user_h, json=order_body(off.id)).status_code == 400
    p = make_product("ok")
    assert client.post("/orders", headers=user_h, json=order_body(p.id, 0)).status_code == 422
    assert client.post("/orders", headers=user_h, json=order_body(p.id, 100)).status_code == 422


def test_my_orders_only_own(client, auth_header, make_product):
    p = make_product()
    a, b = auth_header("a@x.vn"), auth_header("b@x.vn")
    client.post("/orders", headers=a, json=order_body(p.id))
    assert len(client.get("/orders/me", headers=a).json()) == 1
    assert client.get("/orders/me", headers=b).json() == []


def test_user_cancel_rules(client, auth_header, make_product):
    p = make_product()
    a, b = auth_header("a@x.vn"), auth_header("b@x.vn")
    oid = client.post("/orders", headers=a, json=order_body(p.id)).json()["id"]
    assert client.post(f"/orders/{oid}/cancel", headers=b).status_code == 404  # đơn của người khác
    assert client.post(f"/orders/{oid}/cancel", headers=a).json()["status"] == "cancelled"
    assert client.post(f"/orders/{oid}/cancel", headers=a).status_code == 400  # đã huỷ


def test_admin_approve_counts_sold_once(client, user_h, admin_h, make_product, db):
    p = make_product()
    oid = client.post("/orders", headers=user_h, json=order_body(p.id, 3)).json()["id"]
    assert client.post(f"/admin/orders/{oid}/approve", headers=admin_h).json()["status"] == "approved"
    assert client.post(f"/admin/orders/{oid}/approve", headers=admin_h).status_code == 400
    db.expire_all()
    assert db.get(Product, p.id).sold_count == 3


def test_user_cannot_cancel_after_approval(client, user_h, admin_h, make_product):
    p = make_product()
    oid = client.post("/orders", headers=user_h, json=order_body(p.id)).json()["id"]
    client.post(f"/admin/orders/{oid}/approve", headers=admin_h)
    assert client.post(f"/orders/{oid}/cancel", headers=user_h).status_code == 400


def test_cancelled_order_does_not_count_sold(client, user_h, admin_h, make_product, db):
    p = make_product()
    oid = client.post("/orders", headers=user_h, json=order_body(p.id)).json()["id"]
    client.post(f"/admin/orders/{oid}/cancel", headers=admin_h)
    db.expire_all()
    assert db.get(Product, p.id).sold_count == 0


def test_export_is_xlsx(client, admin_h):
    r = client.get("/admin/orders-export", headers=admin_h)
    assert r.headers["content-type"].startswith("application/vnd.openxmlformats")
    assert r.content[:2] == b"PK"


# ---- đánh giá
def test_review_rules(client, user_h, admin_h, make_product):
    make_product("sp")
    url = "/products/sp/reviews"
    assert client.post(url, json={"rating": 5}).status_code == 401
    assert client.post(url, headers=user_h, json={"rating": 6}).status_code == 422
    assert client.post(url, headers=user_h, json={"rating": 0}).status_code == 422
    r = client.post(url, headers=user_h, json={"rating": 4, "comment": "<b>tốt</b>"})
    assert r.status_code == 201 and r.json()["comment"] == "<b>tốt</b>"  # lưu nguyên văn, frontend hiển thị dạng chữ
    assert client.post(url, headers=user_h, json={"rating": 5}).status_code == 409
    assert client.post("/products/none/reviews", headers=user_h, json={"rating": 5}).status_code == 404

    data = client.get(url).json()
    assert data["count"] == 1 and data["average"] == 4.0 and data["distribution"]["4"] == 1
    assert client.delete(f"/admin/reviews/{r.json()['id']}", headers=admin_h).status_code == 204
    assert client.get(url).json()["count"] == 0


def test_review_average_and_pagination(client, auth_header, make_product):
    make_product("sp")
    for i, rating in enumerate([5, 4, 4]):
        client.post("/products/sp/reviews", headers=auth_header(f"u{i}@x.vn"), json={"rating": rating})
    data = client.get("/products/sp/reviews?limit=2").json()
    assert data["count"] == 3 and data["average"] == 4.3 and len(data["items"]) == 2
    assert len(client.get("/products/sp/reviews?limit=2&offset=2").json()["items"]) == 1


# ---- khuyến mãi
def _promo(**kw):
    now = datetime.now(timezone.utc)
    return {"name": "KM", "discount_percent": 10, "start_at": (now - timedelta(days=1)).isoformat(),
            "end_at": (now + timedelta(days=1)).isoformat(), **kw}


def test_promotion_crud(client, admin_h, user_h, make_product, db):
    p = make_product("sp", price=100_000)
    pid = client.post("/admin/promotions", headers=admin_h, json=_promo()).json()["id"]
    assert client.put(f"/admin/promotions/{pid}", headers=user_h, json=_promo()).status_code == 403
    assert client.put(f"/admin/promotions/{pid}", headers=admin_h, json=_promo(discount_percent=30)).json()["discount_percent"] == 30
    assert client.put(f"/admin/promotions/{pid}", headers=admin_h, json=_promo(discount_percent=95)).status_code == 422
    assert client.put("/admin/promotions/999", headers=admin_h, json=_promo()).status_code == 404

    p.promotion_id = pid
    db.merge(p)
    db.commit()
    assert client.get("/products/sp").json()["sale_price"] == 70_000
    assert client.delete(f"/admin/promotions/{pid}", headers=admin_h).status_code == 204
    after = client.get("/products/sp").json()
    assert after["promotion"] is None and after["sale_price"] == 100_000


def test_expired_promotion_not_applied(client, admin_h, make_product, db):
    p = make_product("sp", price=100_000)
    now = datetime.now(timezone.utc)
    pid = client.post("/admin/promotions", headers=admin_h, json=_promo(start_at=(now - timedelta(days=5)).isoformat(), end_at=(now - timedelta(days=1)).isoformat())).json()["id"]
    p.promotion_id = pid
    db.merge(p)
    db.commit()
    assert client.get("/products/sp").json()["sale_price"] == 100_000
    assert client.get("/promotions").json() == []


# ---- bài viết, nhận tin, upload
def test_post_crud_admin_only(client, admin_h, user_h):
    body = {"title": "T", "slug": "t", "content": "## H"}
    assert client.post("/admin/posts", headers=user_h, json=body).status_code == 403
    pid = client.post("/admin/posts", headers=admin_h, json=body).json()["id"]
    assert client.get("/posts/t").json()["title"] == "T"
    assert client.delete(f"/admin/posts/{pid}", headers=admin_h).status_code == 204
    assert client.get("/posts/t").status_code == 404


def test_subscribe_is_idempotent_and_validated(client, admin_h):
    for _ in range(2):
        assert client.post("/subscribe", json={"email": "A@b.vn"}).status_code == 204
    assert client.post("/subscribe", json={"email": "bad"}).status_code == 422
    assert [s["email"] for s in client.get("/admin/subscribers", headers=admin_h).json()] == ["a@b.vn"]


def test_upload_validates_content(client, admin_h, monkeypatch):
    monkeypatch.setattr("app.routers.admin.upload_bytes", lambda data, key, ct: f"http://minio/{key}")
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 20
    ok = client.post("/admin/upload?folder=posts", headers=admin_h, files={"file": ("a.png", io.BytesIO(png), "image/png")})
    assert ok.status_code == 200 and ok.json()["url"].endswith(".png")
    bad = client.post("/admin/upload", headers=admin_h, files={"file": ("a.png", io.BytesIO(b"<html>"), "image/png")})  # Content-Type giả
    assert bad.status_code == 400
    big = client.post("/admin/upload", headers=admin_h, files={"file": ("a.png", io.BytesIO(png + b"0" * 5_300_000), "image/png")})
    assert big.status_code == 413
    assert client.post("/admin/upload?folder=evil", headers=admin_h, files={"file": ("a.png", io.BytesIO(png), "image/png")}).status_code == 400
