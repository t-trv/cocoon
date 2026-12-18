from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    full_name: str = Field(min_length=1, max_length=120)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: int
    email: str
    full_name: str
    role: str


class TokenOut(BaseModel):
    access_token: str
    user: UserOut


# ---- catalog
class CategoryOut(ORM):
    id: int
    name: str
    slug: str


class PromotionIn(BaseModel):
    name: str
    discount_percent: float = Field(ge=1, le=90)
    start_at: datetime
    end_at: datetime


class PromotionOut(ORM, PromotionIn):
    id: int


class Ingredient(BaseModel):
    name: str = Field(max_length=120)
    description: str = Field(default="", max_length=1000)


class ProductDetails(BaseModel):
    """Nội dung trang chi tiết (lưu JSONB). Mọi trường đều tuỳ chọn."""
    tags: list[Annotated[str, Field(max_length=60)]] = Field(default_factory=list, max_length=12)  # "không chứa cồn"...
    suitable_for: str = Field(default="", max_length=300)  # Thích hợp với
    key_ingredients: str = Field(default="", max_length=500)  # Thành phần chính (rút gọn)
    story: str = Field(default="", max_length=8000)  # mô tả dài, ngắt đoạn bằng dòng trống
    ideal_for: list[Annotated[str, Field(max_length=200)]] = Field(default_factory=list, max_length=10)  # Lý tưởng cho
    benefits: list[Annotated[str, Field(max_length=300)]] = Field(default_factory=list, max_length=10)  # Công dụng
    ingredients: list[Ingredient] = Field(default_factory=list, max_length=12)  # Thành phần chính (chi tiết)
    usage: str = Field(default="", max_length=1500)  # Cách sử dụng
    amount: str = Field(default="", max_length=300)  # Lượng dùng
    texture: str = Field(default="", max_length=300)  # Kết cấu
    scent: str = Field(default="", max_length=300)  # Mùi hương
    note: str = Field(default="", max_length=500)  # Lưu ý
    origin: str = Field(default="", max_length=100)  # Xuất xứ


class ProductIn(BaseModel):
    name: str
    slug: str
    description: str = ""
    price: int = Field(ge=0)
    image_url: str = ""
    images: list[str] = Field(default_factory=list, max_length=8)  # ảnh phụ
    details: ProductDetails = Field(default_factory=ProductDetails)
    category_id: int | None = None
    promotion_id: int | None = None
    is_active: bool = True


class ProductOut(ORM):
    """Dùng cho danh sách / thẻ sản phẩm (không kèm nội dung chi tiết)."""
    id: int
    name: str
    slug: str
    description: str
    price: int
    sale_price: int
    sold_count: int
    image_url: str
    is_active: bool
    category: CategoryOut | None
    promotion: PromotionOut | None


class ProductDetailOut(ProductOut):
    images: list[str]
    details: ProductDetails


# ---- reviews
class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)
    skin_type: str = Field(default="", max_length=40)


class ReviewOut(BaseModel):
    id: int
    author: str
    skin_type: str
    rating: int
    comment: str
    created_at: datetime


class ReviewsOut(BaseModel):
    average: float
    count: int
    distribution: dict[int, int]  # {5: n, 4: n, ...}
    items: list[ReviewOut]


class PostIn(BaseModel):
    title: str
    slug: str
    summary: str = ""
    content: str = ""
    image_url: str = ""


class PostOut(ORM, PostIn):
    id: int
    created_at: datetime


class SubscribeIn(BaseModel):
    email: EmailStr


# ---- orders
class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=99)


class OrderIn(BaseModel):
    full_name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=8, max_length=20)
    address: str = Field(min_length=5, max_length=500)
    note: str = Field(default="", max_length=500)
    payment_method: Literal["cod", "qr"] = "cod"
    items: list[OrderItemIn] = Field(min_length=1)


class OrderItemOut(ORM):
    product_id: int | None
    image_url: str
    name: str
    price: int
    quantity: int


class OrderOut(ORM):
    id: int
    user_id: int
    full_name: str
    phone: str
    address: str
    note: str
    subtotal: int
    shipping_fee: int
    total: int
    payment_method: str
    status: str
    created_at: datetime
    items: list[OrderItemOut]
