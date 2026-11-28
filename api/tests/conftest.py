"""Test chạy trên database riêng `cocoon_test` (tự tạo), không đụng dữ liệu dev."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app import models  # noqa: F401  (đăng ký bảng vào Base)
from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.models import Category, Product, Promotion, User
from app.routers import auth
from app.security import hash_password

TEST_URL = make_url(settings.database_url).set(database="cocoon_test")


def _ensure_database():
    admin = create_engine(make_url(settings.database_url), isolation_level="AUTOCOMMIT")
    with admin.connect() as c:
        if not c.scalar(text("select 1 from pg_database where datname='cocoon_test'")):
            c.execute(text("create database cocoon_test"))
    admin.dispose()


_ensure_database()
engine = create_engine(TEST_URL)
Session = sessionmaker(engine, expire_on_commit=False)
Base.metadata.create_all(engine)


def _override_db():
    with Session() as db:
        yield db


app.dependency_overrides[get_db] = _override_db


@pytest.fixture(autouse=True)
def clean():
    with engine.begin() as c:
        c.execute(text("truncate " + ",".join(t.name for t in Base.metadata.sorted_tables) + " restart identity cascade"))
    auth._fails.clear()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def db():
    with Session() as s:
        yield s


@pytest.fixture
def make_user(db):
    def make(email="u@x.vn", role="user", password="secret1", name="Người Dùng"):
        u = User(email=email, password_hash=hash_password(password), full_name=name, role=role)
        db.add(u)
        db.commit()
        return u
    return make


@pytest.fixture
def auth_header(client, make_user):
    def get(email="u@x.vn", role="user"):
        make_user(email, role)
        token = client.post("/auth/login", json={"email": email, "password": "secret1"}).json()["access_token"]
        return {"Authorization": f"Bearer {token}"}
    return get


@pytest.fixture
def user_h(auth_header):
    return auth_header("u@x.vn", "user")


@pytest.fixture
def admin_h(auth_header):
    return auth_header("admin@x.vn", "admin")


@pytest.fixture
def make_product(db):
    def make(slug="sp-1", price=200_000, active=True, promo_percent=None):
        cat = db.query(Category).first() or Category(name="Dưỡng da", slug="duong-da")
        db.add(cat)
        promo = None
        if promo_percent:
            from datetime import datetime, timedelta, timezone
            now = datetime.now(timezone.utc)
            promo = Promotion(name="KM", discount_percent=promo_percent, start_at=now - timedelta(days=1), end_at=now + timedelta(days=1))
            db.add(promo)
        db.flush()
        p = Product(slug=slug, name=f"SP {slug}", price=price, category_id=cat.id, is_active=active, promotion_id=promo.id if promo else None)
        db.add(p)
        db.commit()
        return p
    return make
