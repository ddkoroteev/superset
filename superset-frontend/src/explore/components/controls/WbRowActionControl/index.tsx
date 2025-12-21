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

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ContextMenuRowActionInput,
  ensureIsArray,
  SupersetClient,
  t,
} from '@superset-ui/core';
import { ColumnMeta } from '@superset-ui/chart-controls';
import { Alert, styled } from '@apache-superset/core/ui';
import { Input, Select, Space } from '@superset-ui/core/components';
import type { SelectValue } from '@superset-ui/core/components/Select';

type AllowedWbRowAction = {
  action_id: string;
  title?: string;
  execute_url?: string | null;
  required_context?: string[];
  inputs?: ContextMenuRowActionInput[];
};

type AllowedWbRowActionsResponse = {
  result?: AllowedWbRowAction[];
};

export type WbRowActionControlValue = {
  action_id?: string;
  title?: string;
  execute_url?: string;
  required_context?: string[];
  inputs?: ContextMenuRowActionInput[];
  mappings?: Record<string, string | undefined>;
};

type ExploreDatasource = {
  id?: number;
  columns?: ColumnMeta[];
};

type ExploreStateLike = {
  datasource?: ExploreDatasource;
};

type FormDataLike = {
  datasource?: string;
};

export type WbRowActionControlProps = WbRowActionControlValue & {
  // Control components inside Explore receive `exploreState` and `form_data`, but `datasource`
  // is not always passed through (e.g. inside CollectionControl). Keep this optional and
  // derive from `exploreState`/`form_data` when needed.
  datasource?: ExploreDatasource;
  exploreState?: ExploreStateLike;
  form_data?: FormDataLike;
  controls?: Record<string, { value?: unknown } | undefined>;

  onChange: (value: Partial<WbRowActionControlValue>) => void;
};

const Container = styled.div`
  width: 100%;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(120px, 1fr) minmax(0, 2fr);
  gap: ${({ theme }) => theme.sizeUnit * 2}px;
  align-items: center;

  /* Prevent horizontal scrollbars in the Explore control panel */
  > * {
    min-width: 0;
  }
`;

function getSingleSelectRawValue(value: SelectValue): string | number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (Array.isArray(value)) return undefined;

  if (
    typeof value === 'object' &&
    'value' in value &&
    (typeof (value as { value?: unknown }).value === 'string' ||
      typeof (value as { value?: unknown }).value === 'number')
  ) {
    return (value as { value: string | number }).value;
  }

  return undefined;
}

function parseDatasourceId(datasource: unknown): number | undefined {
  if (typeof datasource !== 'string') return undefined;
  const [idPart] = datasource.split('__');
  const id = Number(idPart);
  return Number.isFinite(id) ? id : undefined;
}

export default function WbRowActionControl(props: WbRowActionControlProps) {
  const {
    action_id,
    title,
    execute_url,
    required_context,
    inputs,
    mappings,
    datasource,
    exploreState,
    form_data,
    controls,
    onChange,
  } = props;

  const effectiveDatasource = datasource ?? exploreState?.datasource;
  const datasourceId =
    effectiveDatasource?.id ?? parseDatasourceId(form_data?.datasource);

  const [allowedActions, setAllowedActions] = useState<AllowedWbRowAction[]>([]);
  const [allowedActionsError, setAllowedActionsError] = useState<string | null>(null);
  const [allowedActionsLoading, setAllowedActionsLoading] = useState(false);

  useEffect(() => {
    if (!datasourceId) {
      setAllowedActions([]);
      setAllowedActionsError(null);
      setAllowedActionsLoading(false);
      return;
    }

    let isMounted = true;
    setAllowedActionsLoading(true);
    setAllowedActionsError(null);

    SupersetClient.get({
      endpoint: `/api/v1/dataset/${datasourceId}/wb_row_actions/`,
    })
      .then(resp => {
        if (!isMounted) return;
        const json = (resp.json ?? {}) as AllowedWbRowActionsResponse;
        setAllowedActions(
          ensureIsArray(json.result).filter(
            (a): a is AllowedWbRowAction =>
              Boolean(a && typeof a.action_id === 'string' && a.action_id.trim()),
          ),
        );
      })
      .catch(() => {
        if (!isMounted) return;
        setAllowedActionsError(
          t('Failed to load globally configured row actions for this dataset'),
        );
        setAllowedActions([]);
      })
      .finally(() => {
        if (!isMounted) return;
        setAllowedActionsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [datasourceId]);

  const allowedActionsById = useMemo(() => {
    const map = new Map<string, AllowedWbRowAction>();
    allowedActions.forEach(a => {
      map.set(a.action_id, a);
    });
    return map;
  }, [allowedActions]);

  const allowedActionIds = useMemo(
    () => new Set(allowedActions.map(a => a.action_id)),
    [allowedActions],
  );

  const allowedActionsOptions = useMemo(
    () =>
      allowedActions.map(a => ({
        value: a.action_id,
        label: a.title?.trim() ? `${a.title.trim()} (${a.action_id})` : a.action_id,
      })),
    [allowedActions],
  );

  const columnOptions = useMemo(
    () =>
      ensureIsArray(effectiveDatasource?.columns).map(col => ({
        value: col.column_name,
        label: col.verbose_name || col.column_name,
      })),
    [effectiveDatasource?.columns],
  );

  const requiredContext = useMemo(
    () => ensureIsArray(required_context),
    [required_context],
  );

  const selectedColumnNames = useMemo(() => {
    const names: string[] = [];

    const pushFromValue = (value: unknown) => {
      ensureIsArray(value).forEach(v => {
        if (typeof v === 'string') {
          names.push(v);
          return;
        }
        if (
          typeof v === 'object' &&
          v !== null &&
          'column_name' in v &&
          typeof (v as { column_name?: unknown }).column_name === 'string'
        ) {
          names.push((v as { column_name: string }).column_name);
        }
      });
    };

    pushFromValue(controls?.all_columns?.value);
    pushFromValue(controls?.groupby?.value);

    return new Set(names);
  }, [controls?.all_columns?.value, controls?.groupby?.value]);

  const handleActionIdChange = useCallback(
    (nextActionId: SelectValue) => {
      const rawValue = getSingleSelectRawValue(nextActionId);
      if (rawValue === undefined) {
        onChange({
          action_id: undefined,
          execute_url: undefined,
          required_context: undefined,
          inputs: undefined,
          mappings: undefined,
        });
        return;
      }

      const nextId = String(rawValue);
      const selected = allowedActionsById.get(nextId);
      const selectedRequired = ensureIsArray(selected?.required_context);
      const selectedInputs = ensureIsArray(selected?.inputs);
      const selectedExecuteUrl = selected?.execute_url ?? undefined;
      const allowedTitle = selected?.title?.trim() || undefined;

      const nextMappings: Record<string, string | undefined> = {
        ...(mappings ?? {}),
      };
      selectedRequired.forEach(key => {
        if (!(key in nextMappings)) {
          nextMappings[key] = undefined;
        }
      });

      onChange({
        action_id: nextId,
        // keep custom title if the user already set one
        title: title?.trim() ? title : allowedTitle,
        execute_url: selectedExecuteUrl ? String(selectedExecuteUrl) : undefined,
        required_context: selectedRequired,
        inputs: selectedInputs,
        mappings: nextMappings,
      });
    },
    [allowedActionsById, mappings, onChange, title],
  );

  const handleTitleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      onChange({ title: e.target.value });
    },
    [onChange],
  );

  const handleMappingChange = useCallback(
    (contextKey: string, columnValue: SelectValue) => {
      const rawValue = getSingleSelectRawValue(columnValue);
      const columnName = typeof rawValue === 'string' ? rawValue : undefined;
      onChange({
        mappings: {
          ...(mappings ?? {}),
          [contextKey]: columnName,
        },
      });
    },
    [mappings, onChange],
  );

  const validationIssues = useMemo(() => {
    const issues: string[] = [];

    if (
      action_id &&
      datasourceId &&
      !allowedActionsLoading &&
      !allowedActionsError &&
      allowedActionIds.size > 0 &&
      !allowedActionIds.has(action_id)
    ) {
      issues.push(
        t(
          'Selected action is not allowed for this dataset by global settings: %s',
          action_id,
        ),
      );
    }

    requiredContext.forEach(contextKey => {
      const mappedColumn = mappings?.[contextKey];
      if (!mappedColumn) {
        issues.push(t('Missing mapping for required context key: %s', contextKey));
        return;
      }
      const columnExists = ensureIsArray(effectiveDatasource?.columns).some(
        col => col.column_name === mappedColumn,
      );
      if (!columnExists) {
        issues.push(
          t('Mapping references a missing column: %s → %s', contextKey, mappedColumn),
        );
      } else if (selectedColumnNames.size > 0 && !selectedColumnNames.has(mappedColumn)) {
        issues.push(
          t(
            'Mapped column is not selected in the chart query: %s (action may not appear on the dashboard)',
            mappedColumn,
          ),
        );
      }
    });
    return issues;
  }, [
    action_id,
    allowedActionIds,
    allowedActionsError,
    allowedActionsLoading,
    effectiveDatasource?.columns,
    datasourceId,
    mappings,
    requiredContext,
    selectedColumnNames,
  ]);

  return (
    <Container>
      <Space direction="vertical" style={{ width: '100%' }}>
        {allowedActionsError && (
          <Alert type="error" message={allowedActionsError} showIcon />
        )}
        {datasourceId &&
          !allowedActionsLoading &&
          !allowedActionsError &&
          allowedActions.length === 0 && (
            <Alert
              type="warning"
              showIcon
              message={t('No globally configured actions for this dataset')}
              description={t(
                'Ask an admin to add allowed actions in Settings → Manage → Row actions.',
              )}
            />
          )}
        <Row>
          <div>{t('Action')}</div>
          <div style={{ width: '100%' }}>
            <Select
              ariaLabel={t('Action')}
              loading={allowedActionsLoading}
              options={allowedActionsOptions}
              value={action_id}
              onChange={handleActionIdChange}
              placeholder={t('Select an action')}
            />
          </div>
        </Row>
        {execute_url ? (
          <div className="text-muted">{t('Execute URL: %s', execute_url)}</div>
        ) : null}
        <Row>
          <div>{t('Title (optional)')}</div>
          <Input value={title} onChange={handleTitleChange} style={{ width: '100%' }} />
        </Row>

        {requiredContext.length > 0 && (
          <>
            <div>{t('Context mappings')}</div>
            {requiredContext.map(contextKey => (
              <Row key={contextKey}>
                <div>{contextKey}</div>
                <div style={{ width: '100%' }}>
                  <Select
                    ariaLabel={t('Column for %s', contextKey)}
                    options={columnOptions}
                    value={mappings?.[contextKey]}
                    onChange={value => handleMappingChange(contextKey, value)}
                    placeholder={t('Select a column')}
                  />
                </div>
              </Row>
            ))}
          </>
        )}

        {validationIssues.length > 0 && (
          <Alert
            type="warning"
            showIcon
            message={t('Row actions configuration needs attention')}
            description={
              <ul>
                {validationIssues.map(issue => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            }
          />
        )}

        {/* Show a hint about which schema will be used in Dashboard */}
        {inputs?.length ? (
          <div className="text-muted">
            {t('This action will prompt for %s parameter(s) in the dashboard.', inputs.length)}
          </div>
        ) : null}
      </Space>
    </Container>
  );
}


