/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { ContextMenuRowActionInput } from '@superset-ui/core';
import { TableChartFormData } from '@superset-ui/plugin-chart-table';

export const WB_TABLE_ACTIONS_VIZ_TYPE = 'wb-table-actions';

export type WbRowActionConfig = {
  /**
   * Used by Explore's CollectionControl for stable rendering/reordering.
   * (Generated automatically when adding a new item.)
   */
  key?: string;
  action_id?: string;
  title?: string;
  execute_url?: string;

  /**
   * Snapshot of the action schema from Superset global settings at the time of config.
   * Stored on the chart instance so Dashboard view doesn't need extra fetches.
   */
  required_context?: string[];
  inputs?: ContextMenuRowActionInput[];

  /**
   * Map "context key" -> "column name" in the table row.
   * Example: { cabinet_id: "cabinet_id", advert_id: "advert_id" }
   */
  mappings?: Record<string, string | undefined>;
};

export type WbTableActionsFormData = TableChartFormData & {
  wb_row_actions?: WbRowActionConfig[];
};


