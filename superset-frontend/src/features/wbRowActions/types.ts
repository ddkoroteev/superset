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

export type WbRowActionDataset = {
  id: number;
  table_name: string;
  schema?: string | null;
  database?: {
    database_name: string;
  };
};

export type WbRowAction = {
  id: number;
  action_id: string;
  title?: string | null;
  enabled: boolean;
  execute_url?: string | null;
  /**
   * JSON encoded list of strings (stored as text in DB).
   * Example: ["user_id","order_id"]
   */
  required_context?: string | null;
  /**
   * JSON encoded list of ContextMenuRowActionInput objects (stored as text in DB).
   */
  inputs?: string | null;
  dataset_id: number;
  dataset?: WbRowActionDataset;
  changed_on_delta_humanized?: string;
  created_on_delta_humanized?: string;
  changed_by?: {
    first_name: string;
    last_name: string;
  };
  created_by?: {
    first_name: string;
    last_name: string;
  };
};


