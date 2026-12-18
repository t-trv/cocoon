from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.db import get_db
from app.deps import current_user
from app.models import Order, OrderItem, Product, User
from app.schemas import OrderIn, OrderOut

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=201)
def create_order(data: OrderIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    ids = {i.product_id for i in data.items}
    products = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_(ids), Product.is_active))}
    if len(products) != len(ids):
        raise HTTPException(400, "Có sản phẩm không còn bán")

    items = [
        OrderItem(product_id=i.product_id, name=products[i.product_id].name,
                  price=products[i.product_id].sale_price, quantity=i.quantity)
        for i in data.items
    ]
    subtotal = sum(i.price * i.quantity for i in items)
    fee = 0 if subtotal >= settings.free_ship_from else settings.ship_fee
    order = Order(
        user_id=user.id, full_name=data.full_name, phone=data.phone, address=data.address,
        note=data.note, payment_method=data.payment_method, subtotal=subtotal, shipping_fee=fee, total=subtotal + fee, items=items,
    )
    db.add(order)
    db.commit()
    return order


@router.get("/me", response_model=list[OrderOut])
def my_orders(user: User = Depends(current_user), db: Session = Depends(get_db)):
    stmt = select(Order).options(selectinload(Order.items).selectinload(OrderItem.product)).where(Order.user_id == user.id).order_by(Order.id.desc())
    return db.scalars(stmt).all()


@router.post("/{id}/cancel", response_model=OrderOut)
def cancel_my_order(id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    order = db.get(Order, id)
    if not order or order.user_id != user.id:
        raise HTTPException(404, "Không tìm thấy đơn hàng")
    if order.status != "pending":
        raise HTTPException(400, "Chỉ huỷ được đơn đang chờ duyệt")
    order.status = "cancelled"
    db.commit()
    return order
