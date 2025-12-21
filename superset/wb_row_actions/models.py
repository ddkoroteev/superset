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

from __future__ import annotations

import sqlalchemy as sa
from flask_appbuilder import Model
from sqlalchemy.orm import relationship
from sqlalchemy.schema import UniqueConstraint

from superset.connectors.sqla.models import SqlaTable
from superset.models.helpers import AuditMixinNullable, UUIDMixin
from superset.utils.core import MediumText


class WbRowAction(Model, AuditMixinNullable, UUIDMixin):  # pylint: disable=too-few-public-methods
    """
    Global registry of WB Row Actions available for a given dataset.

    Action definitions (required_context + inputs + execute_url) are stored in Superset
    and can be configured under Settings → Manage → Row actions.
    """

    __tablename__ = "wb_row_actions"
    __table_args__ = (
        UniqueConstraint(
            "dataset_id",
            "action_id",
            name="uq_wb_row_actions_dataset_id_action_id",
        ),
    )

    id = sa.Column(sa.Integer, primary_key=True)

    dataset_id = sa.Column(
        sa.Integer,
        sa.ForeignKey("tables.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    dataset = relationship(SqlaTable, foreign_keys=[dataset_id])

    action_id = sa.Column(sa.String(255), nullable=False)
    title = sa.Column(sa.String(255), nullable=True)
    enabled = sa.Column(sa.Boolean, default=True, nullable=False)

    # JSON encoded as text to avoid DB-specific JSON types and match existing Superset patterns.
    required_context = sa.Column(MediumText(), default="[]", nullable=False)
    inputs = sa.Column(MediumText(), default="[]", nullable=False)

    # URL or path to execute the action (POST). In embedded deployments this is typically a
    # same-origin path (e.g. `/actions/execute`).
    execute_url = sa.Column(sa.String(2048), nullable=True)

    def __repr__(self) -> str:
        return (
            "WbRowAction("
            f"id={self.id}, dataset_id={self.dataset_id}, action_id={self.action_id!r}"
            ")"
        )


