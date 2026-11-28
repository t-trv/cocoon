"""Tạo user với role bất kỳ (vd admin). Dùng:
python create_user.py admin@cocoon.vn 'mat-khau' 'Quản trị' admin
"""
import sys

from sqlalchemy import select

from app.db import SessionLocal
from app.models import User
from app.security import hash_password

if len(sys.argv) != 5:
    sys.exit(__doc__)
email, password, full_name, role = sys.argv[1:]

with SessionLocal() as db:
    user = db.scalar(select(User).where(User.email == email.lower()))
    if user:
        user.role, user.password_hash = role, hash_password(password)
    else:
        db.add(User(email=email.lower(), password_hash=hash_password(password), full_name=full_name, role=role))
    db.commit()
print(f"OK: {email} -> {role}")
