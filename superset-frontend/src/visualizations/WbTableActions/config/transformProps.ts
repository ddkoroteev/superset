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

import {
  ContextMenuFilters,
  ContextMenuRowAction,
  ensureIsArray,
} from '@superset-ui/core';
import {
  TableChartProps,
  TableChartTransformedProps,
} from '@superset-ui/plugin-chart-table';
// eslint-disable-next-line import/no-named-as-default
import baseTransformProps from '../../../../plugins/plugin-chart-table/src/transformProps';
import { WbRowActionConfig, WbTableActionsFormData } from '../types';

function isMissingContextValue(value: unknown): boolean {
  // 0 is a valid context value
  if (value === 0) return false;
  if (value === null || value === undefined) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  return false;
}

function hasColumnName(value: unknown): value is { column_name: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'column_name' in value &&
    typeof (value as { column_name?: unknown }).column_name === 'string'
  );
}

function getDrillToDetailColumnKey(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (hasColumnName(value)) return value.column_name;
  return undefined;
}

function buildRowActions(
  configs: WbRowActionConfig[],
  drillToDetail: ContextMenuFilters['drillToDetail'],
): ContextMenuFilters['rowActions'] | undefined {
  if (!drillToDetail?.length) return undefined;

  const valuesByColumn = new Map<string, unknown>();
  drillToDetail.forEach(filterClause => {
    const colKey = getDrillToDetailColumnKey(filterClause.col);
    if (colKey) {
      valuesByColumn.set(colKey, filterClause.val);
    }
  });

  const actions: ContextMenuRowAction[] = [];
  configs.forEach(config => {
    const actionId = config.action_id?.trim();
    if (!actionId) return;

    const requiredContext = ensureIsArray(config.required_context);
    const mappings = config.mappings ?? {};

    const context: Record<string, unknown> = {};
    // First, map all configured keys (so optional context can be passed too)
    Object.entries(mappings).forEach(([contextKey, columnName]) => {
      if (!contextKey || !columnName) return;
      if (!valuesByColumn.has(columnName)) return;
      context[contextKey] = valuesByColumn.get(columnName);
    });

    // Then validate required context
    const hasAllRequired = requiredContext.every(contextKey => {
      const mappedColumn = mappings[contextKey];
      if (!mappedColumn) return false;
      const value = context[contextKey];
      return !isMissingContextValue(value);
    });

    if (!hasAllRequired) return;

    actions.push({
      action_id: actionId,
      title: config.title?.trim() || undefined,
      execute_url: config.execute_url?.trim() || undefined,
      context,
      inputs: config.inputs,
    });
  });

  if (actions.length === 0) return undefined;
  return { actions };
}

export const transformProps = (
  chartProps: TableChartProps & { rawFormData: WbTableActionsFormData },
): TableChartTransformedProps => {
  const base = baseTransformProps(chartProps);
  const originalOnContextMenu = base.onContextMenu;

  const wbRowActions = ensureIsArray(chartProps.rawFormData.wb_row_actions);

  if (!originalOnContextMenu || wbRowActions.length === 0) {
    return base;
  }

  // The upstream table chart disables context menu support in Raw records mode,
  // which causes ChartRenderer to use a fallback context menu (without filters).
  // Row actions rely on per-row values (drillToDetail-like filters), so we
  // intentionally enable the table context menu when actions are configured.
  const forceContextMenuInRawRecords = Boolean(base.isRawRecords);

  return {
    ...base,
    isRawRecords: forceContextMenuInRawRecords ? false : base.isRawRecords,
    onContextMenu: (clientX, clientY, filters) => {
      const rowActions = buildRowActions(wbRowActions, filters?.drillToDetail);
      originalOnContextMenu(clientX, clientY, {
        ...filters,
        rowActions,
      });
    },
  };
};


