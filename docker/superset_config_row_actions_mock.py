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

"""
Local docker override to support row action execution testing.

Superset enables a Content Security Policy (CSP) via Flask-Talisman by default.
The default CSP blocks `fetch()` to external services (different origin/port).

For local docker testing we whitelist the mock service on localhost:5055.
"""

from __future__ import annotations

import copy
from typing import Any

from superset import config as base_config


def _add_connect_src(cfg: dict[str, Any], origins: list[str]) -> dict[str, Any]:
    cfg_copy = copy.deepcopy(cfg)
    csp = cfg_copy.get("content_security_policy") or {}
    connect_src = csp.get("connect-src") or []
    if isinstance(connect_src, str):
        connect_src = [connect_src]
    for origin in origins:
        if origin not in connect_src:
            connect_src.append(origin)
    csp["connect-src"] = connect_src
    cfg_copy["content_security_policy"] = csp
    return cfg_copy


_MOCK_ORIGINS = [
    "http://localhost:5055",
    "http://127.0.0.1:5055",
]

# Ensure both dev and non-dev configs allow the local mock service.
TALISMAN_CONFIG = _add_connect_src(base_config.TALISMAN_CONFIG, _MOCK_ORIGINS)
TALISMAN_DEV_CONFIG = _add_connect_src(base_config.TALISMAN_DEV_CONFIG, _MOCK_ORIGINS)



