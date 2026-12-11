"""Create user, repository, and analysis snapshot tables."""

from alembic import op
import sqlalchemy as sa

revision = "20261204_01"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column("login", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=True),
        sa.Column("avatar_url", sa.String(length=500), nullable=False),
    )
    op.create_index("ix_users_login", "users", ["login"])
    op.create_table(
        "repositories",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column("owner_id", sa.BigInteger(), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.String(length=1000), nullable=True),
        sa.Column("language", sa.String(length=100), nullable=True),
        sa.Column("private", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("stars", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("forks", sa.Integer(), nullable=False, server_default="0"),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_repositories_owner_id", "repositories", ["owner_id"])
    op.create_index("ix_repositories_full_name", "repositories", ["full_name"])
    op.create_table(
        "analysis_snapshots",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("repository_id", sa.BigInteger(), nullable=False),
        sa.Column("health_score", sa.Integer(), nullable=False),
        sa.Column("metrics", sa.JSON(), nullable=False),
        sa.Column(
            "analyzed_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["repository_id"], ["repositories.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_analysis_snapshots_user_id", "analysis_snapshots", ["user_id"])
    op.create_index(
        "ix_analysis_snapshots_repository_id",
        "analysis_snapshots",
        ["repository_id"],
    )
    op.create_index(
        "ix_analysis_snapshots_analyzed_at",
        "analysis_snapshots",
        ["analyzed_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_analysis_snapshots_analyzed_at", table_name="analysis_snapshots")
    op.drop_index("ix_analysis_snapshots_repository_id", table_name="analysis_snapshots")
    op.drop_index("ix_analysis_snapshots_user_id", table_name="analysis_snapshots")
    op.drop_table("analysis_snapshots")
    op.drop_index("ix_repositories_full_name", table_name="repositories")
    op.drop_index("ix_repositories_owner_id", table_name="repositories")
    op.drop_table("repositories")
    op.drop_index("ix_users_login", table_name="users")
    op.drop_table("users")
