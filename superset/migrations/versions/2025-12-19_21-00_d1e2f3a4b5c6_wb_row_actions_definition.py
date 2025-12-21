# Licensed to the Apache Software Foundation (ASF) under one
# or more contributor license agreements.  See the NOTICE file
# distributed with this work for additional information
# regarding copyright ownership.  The ASF licenses this file
# to you under the Apache License, Version 2.0 (the
# "License"); you may not use this file except in compliance
# with the License.  You may obtain a copy of the License at
#
#   http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing,
# software distributed under the License is distributed on an
# "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
# KIND, either express or implied.  See the License for the
# specific language governing permissions and limitations
# under the License.
"""wb_row_actions definition fields

Revision ID: d1e2f3a4b5c6
Revises: c0a1d9a2e4f5
Create Date: 2025-12-19 21:00:00.000000

"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy import inspect

from superset.utils.core import MediumText

# revision identifiers, used by Alembic.
revision = "d1e2f3a4b5c6"
down_revision = "c0a1d9a2e4f5"

TABLE_NAME = "wb_row_actions"


def _has_column(column_name: str) -> bool:
    bind = op.get_bind()
    inspector = inspect(bind)
    cols = inspector.get_columns(TABLE_NAME)
    return any(col.get("name") == column_name for col in cols)


def upgrade():
    # NOTE: This migration may be applied on existing forks where these columns
    # were introduced in an earlier revision. Make it idempotent.
    if not _has_column("execute_url"):
        op.add_column(TABLE_NAME, sa.Column("execute_url", sa.String(length=2048), nullable=True))
    if not _has_column("required_context"):
        op.add_column(TABLE_NAME, sa.Column("required_context", MediumText(), nullable=True))
    if not _has_column("inputs"):
        op.add_column(TABLE_NAME, sa.Column("inputs", MediumText(), nullable=True))

    if _has_column("required_context"):
        op.execute(f"UPDATE {TABLE_NAME} SET required_context='[]' WHERE required_context IS NULL")
    if _has_column("inputs"):
        op.execute(f"UPDATE {TABLE_NAME} SET inputs='[]' WHERE inputs IS NULL")

    # SQLite doesn't support ALTER COLUMN; keep it nullable in SQLite.
    bind = op.get_bind()
    if bind.dialect.name != "sqlite":
        if _has_column("required_context"):
            op.alter_column(TABLE_NAME, "required_context", existing_type=MediumText(), nullable=False)
        if _has_column("inputs"):
            op.alter_column(TABLE_NAME, "inputs", existing_type=MediumText(), nullable=False)


def downgrade():
    if _has_column("inputs"):
        op.drop_column(TABLE_NAME, "inputs")
    if _has_column("required_context"):
        op.drop_column(TABLE_NAME, "required_context")
    if _has_column("execute_url"):
        op.drop_column(TABLE_NAME, "execute_url")


