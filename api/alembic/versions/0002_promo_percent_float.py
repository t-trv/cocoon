"""promotions.discount_percent: integer -> float

Revision ID: 0002
Revises: 0001
"""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("promotions", "discount_percent", type_=sa.Float(), existing_type=sa.Integer())


def downgrade() -> None:
    op.alter_column("promotions", "discount_percent", type_=sa.Integer(), existing_type=sa.Float(),
                    postgresql_using="round(discount_percent)::integer")
