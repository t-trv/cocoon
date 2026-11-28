import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user
from app.models import User
from app.schemas import LoginIn, RegisterIn, TokenOut, UserOut
from app.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])

# Giới hạn đăng nhập sai: tối đa 5 lần / email / 5 phút (lưu trong bộ nhớ, đủ cho 1 tiến trình)
MAX_FAILS, WINDOW = 5, 300
_fails: dict[str, list[float]] = {}


def _recent_fails(email: str) -> list[float]:
    cutoff = time.monotonic() - WINDOW
    recent = [t for t in _fails.get(email, []) if t > cutoff]
    if recent:
        _fails[email] = recent
    else:
        _fails.pop(email, None)
    return recent


@router.post("/register", response_model=TokenOut, status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Email đã được đăng ký")
    user = User(email=email, password_hash=hash_password(data.password), full_name=data.full_name, role="user")
    db.add(user)
    db.commit()
    return TokenOut(access_token=create_token(user.id), user=user)


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if len(_recent_fails(email)) >= MAX_FAILS:
        raise HTTPException(429, "Đăng nhập sai quá 5 lần, vui lòng thử lại sau 5 phút")
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(data.password, user.password_hash):
        _fails.setdefault(email, []).append(time.monotonic())
        raise HTTPException(401, "Email hoặc mật khẩu không đúng")
    _fails.pop(email, None)
    return TokenOut(access_token=create_token(user.id), user=user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user
