"""add trade tags

Revision ID: 0003_add_trade_tags
Revises: 0002_create_reviews
Create Date: 2026-04-03 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "0003_add_trade_tags"
down_revision = "0002_create_reviews"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("trades", sa.Column("tags", sa.JSON(), server_default="[]", nullable=False))


def downgrade() -> None:
    op.drop_column("trades", "tags")
