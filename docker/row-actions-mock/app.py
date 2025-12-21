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

import json
import logging
import os
from typing import Any

from flask import Flask, jsonify, request
from flask_cors import CORS

logger = logging.getLogger("row_actions_mock")


def create_app() -> Flask:
    app = Flask(__name__)

    # Allow Superset UI (8088) to call this service from the browser in dev.
    # Keep it permissive by default to reduce friction in local docker setups.
    origins = os.environ.get("CORS_ORIGINS", "*")
    CORS(
        app,
        resources={r"/*": {"origins": origins}},
        supports_credentials=False,
        allow_headers=["Content-Type", "X-CSRFToken", "X-GuestToken"],
    )

    @app.get("/health")
    def health() -> Any:
        return jsonify({"ok": True})

    @app.post("/execute")
    def execute() -> Any:
        payload = request.get_json(silent=True) or {}
        try:
            payload_str = json.dumps(payload, ensure_ascii=False, default=str)
        except Exception:  # pragma: no cover  # pylint: disable=broad-except
            payload_str = str(payload)

        # Keep the log line easy to grep in docker logs.
        logger.info(
            "ROW_ACTION_MOCK_EXECUTE remote_addr=%s payload=%s",
            request.remote_addr,
            payload_str[:10_000],
        )
        return jsonify({"ok": True, "message": "Action received"})

    return app


if __name__ == "__main__":
    logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
    port = int(os.environ.get("PORT", "5055"))
    create_app().run(host="0.0.0.0", port=port)



