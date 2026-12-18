"""orders.payment_method

Revision ID: 0006
Revises: 0005
"""
from alembic import op
import sqlalchemy as sa

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("orders", sa.Column("payment_method", sa.String(10), nullable=False, server_default="cod"))


def downgrade() -> None:
    op.drop_column("orders", "payment_method")
