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

from flask_appbuilder.models.sqla.interface import SQLAInterface

from superset.constants import MODEL_API_RW_METHOD_PERMISSION_MAP, RouteMethod
from superset.views.base_api import BaseSupersetModelRestApi
from superset.wb_row_actions.models import WbRowAction


class WbRowActionRestApi(BaseSupersetModelRestApi):
    """
    CRUD API for global WB row actions allowlist.
    """

    datamodel = SQLAInterface(WbRowAction)
    resource_name = "wb_row_action"
    allow_browser_login = True

    include_route_methods = RouteMethod.REST_MODEL_VIEW_CRUD_SET | {
        RouteMethod.RELATED,
    }

    class_permission_name = "WbRowActions"
    method_permission_name = MODEL_API_RW_METHOD_PERMISSION_MAP

    list_columns = [
        "id",
        "action_id",
        "title",
        "enabled",
        "execute_url",
        "required_context",
        "inputs",
        "dataset_id",
        "dataset.id",
        "dataset.schema",
        "dataset.table_name",
        "changed_on_delta_humanized",
        "changed_by.first_name",
        "changed_by.last_name",
    ]
    show_columns = [
        "id",
        "uuid",
        "action_id",
        "title",
        "enabled",
        "execute_url",
        "required_context",
        "inputs",
        "dataset_id",
        "dataset.id",
        "dataset.schema",
        "dataset.table_name",
        "created_on_delta_humanized",
        "created_by.first_name",
        "created_by.last_name",
        "changed_on_delta_humanized",
        "changed_by.first_name",
        "changed_by.last_name",
    ]

    add_columns = [
        "action_id",
        "title",
        "enabled",
        "execute_url",
        "required_context",
        "inputs",
        "dataset_id",
    ]
    edit_columns = add_columns

    order_columns = ["action_id", "enabled", "dataset.table_name", "changed_on_delta_humanized"]

    openapi_spec_tag = "WB Row Actions"


