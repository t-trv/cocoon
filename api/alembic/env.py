from alembic import context

from app import models  # noqa: F401  (đăng ký bảng vào metadata)
from app.db import Base, engine

with engine.connect() as conn:
    context.configure(connection=conn, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
