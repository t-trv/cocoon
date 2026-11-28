from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, joinedload

from app.db import get_db
from app.deps import current_user
from app.models import Category, Post, Product, Promotion, Review, Subscriber, User
from app.schemas import (CategoryOut, PostOut, ProductDetailOut, ProductOut, PromotionOut,
                         ReviewIn, ReviewOut, ReviewsOut, SubscribeIn)

router = APIRouter(tags=["public"])


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db)):
    return db.scalars(select(Category).order_by(Category.id)).all()


@router.get("/products", response_model=list[ProductOut])
def products(
    category: str | None = None,
    promo: bool = False,
    q: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = (
        select(Product)
        .options(joinedload(Product.category), joinedload(Product.promotion))
        .where(Product.is_active)
        .order_by(Product.id.desc())
    )
    if category:
        stmt = stmt.join(Category).where(Category.slug == category)
    if q:
        stmt = stmt.where(Product.name.ilike(f"%{q}%"))
    items = db.scalars(stmt).all()
    return [p for p in items if p.sale_price < p.price] if promo else items


def _active_product(db: Session, slug: str) -> Product:
    p = db.scalar(
        select(Product)
        .options(joinedload(Product.category), joinedload(Product.promotion))
        .where(Product.slug == slug, Product.is_active)
    )
    if not p:
        raise HTTPException(404, "Không tìm thấy sản phẩm")
    return p


@router.get("/products/{slug}", response_model=ProductDetailOut)
def product(slug: str, db: Session = Depends(get_db)):
    return _active_product(db, slug)


def _review_out(r: Review) -> ReviewOut:
    return ReviewOut(id=r.id, author=r.user.full_name, skin_type=r.skin_type, rating=r.rating,
                     comment=r.comment, created_at=r.created_at)


@router.get("/products/{slug}/reviews", response_model=ReviewsOut)
def reviews(slug: str, limit: int = Query(5, ge=1, le=50), offset: int = Query(0, ge=0), db: Session = Depends(get_db)):
    p = _active_product(db, slug)
    rows = db.scalars(
        select(Review).options(joinedload(Review.user)).where(Review.product_id == p.id)
        .order_by(Review.id.desc()).limit(limit).offset(offset)
    ).all()
    counts = dict(db.execute(select(Review.rating, func.count()).where(Review.product_id == p.id).group_by(Review.rating)).all())
    total = sum(counts.values())
    average = round(sum(r * c for r, c in counts.items()) / total, 1) if total else 0.0
    return ReviewsOut(average=average, count=total, distribution={i: counts.get(i, 0) for i in range(5, 0, -1)},
                      items=[_review_out(r) for r in rows])


@router.post("/products/{slug}/reviews", response_model=ReviewOut, status_code=201)
def create_review(slug: str, data: ReviewIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    p = _active_product(db, slug)
    if db.scalar(select(Review.id).where(Review.product_id == p.id, Review.user_id == user.id)):
        raise HTTPException(409, "Bạn đã đánh giá sản phẩm này")
    r = Review(product_id=p.id, user_id=user.id, rating=data.rating, comment=data.comment.strip(), skin_type=data.skin_type.strip())
    db.add(r)
    db.commit()
    r.user = user
    return _review_out(r)


@router.get("/promotions", response_model=list[PromotionOut])
def promotions(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    return db.scalars(select(Promotion).where(Promotion.start_at <= now, Promotion.end_at >= now)).all()


@router.get("/posts", response_model=list[PostOut])
def posts(db: Session = Depends(get_db)):
    return db.scalars(select(Post).order_by(Post.created_at.desc())).all()


@router.get("/posts/{slug}", response_model=PostOut)
def post(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Post).where(Post.slug == slug))
    if not p:
        raise HTTPException(404, "Không tìm thấy bài viết")
    return p


@router.post("/subscribe", status_code=204)
def subscribe(data: SubscribeIn, db: Session = Depends(get_db)):
    db.execute(insert(Subscriber).values(email=data.email.lower()).on_conflict_do_nothing())  # đăng ký lại không báo lỗi
    db.commit()
