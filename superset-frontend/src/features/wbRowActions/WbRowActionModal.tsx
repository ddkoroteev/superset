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

import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ContextMenuRowActionInput,
  getClientErrorObject,
  SupersetClient,
  t,
} from '@superset-ui/core';
import { styled } from '@apache-superset/core/ui';
import { Alert } from '@apache-superset/core/ui';
import {
  AsyncSelect,
  Button,
  Input,
  Select,
  Modal,
  Space,
  Switch,
} from '@superset-ui/core/components';
import { InputNumber } from '@superset-ui/core/components/Input';
import { Icons } from '@superset-ui/core/components/Icons';

import { loadDatasetOptions } from 'src/dashboard/components/nativeFilters/FiltersConfigModal/FiltersConfigForm/DatasetSelect';
import { WbRowAction } from './types';

type DatasetSelectValue = {
  label: string | ReactNode;
  value: number;
};

type WbRowActionModalProps = {
  show: boolean;
  rowAction: WbRowAction | null;
  onHide: () => void;
  onSaved: () => void;
  addDangerToast: (msg: string) => void;
  addSuccessToast: (msg: string) => void;
};

const FormRow = styled.div`
  display: grid;
  grid-template-columns: minmax(160px, 220px) 1fr;
  gap: ${({ theme }) => theme.sizeUnit * 2}px;
  align-items: start;
  /* Avoid default CSS grid "stretch" behavior (it makes Switch become full-width). */
  justify-items: start;

  > :nth-child(2) {
    min-width: 0;
  }

  > :first-child {
    padding-top: ${({ theme }) => theme.sizeUnit}px;
  }
`;

const InputsCard = styled.div`
  width: 100%;
  border: 1px solid ${({ theme }) => theme.colors.grayscale.light2};
  border-radius: ${({ theme }) => theme.borderRadius}px;
  padding: ${({ theme }) => theme.sizeUnit * 2}px;
`;

const InputsHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.sizeUnit * 2}px;
`;

const InputRow = styled.div`
  width: 100%;
  border: 1px solid ${({ theme }) => theme.colors.grayscale.light2};
  border-radius: ${({ theme }) => theme.borderRadius}px;
  padding: ${({ theme }) => theme.sizeUnit * 2}px;
`;

const InputRowGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(160px, 1fr) minmax(140px, 180px) auto auto;
  gap: ${({ theme }) => theme.sizeUnit * 2}px;
  align-items: center;

  > * {
    min-width: 0;
  }
`;

function safeParseJsonArray(value: string | null | undefined): unknown[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeInputs(inputs: unknown[]): ContextMenuRowActionInput[] {
  return inputs
    .filter((item): item is ContextMenuRowActionInput => typeof item === 'object' && item !== null)
    .map(item => item as ContextMenuRowActionInput);
}

function datasetLabel(dataset: WbRowAction['dataset']): string {
  if (!dataset) return '';
  const table = dataset.schema ? `${dataset.schema}.${dataset.table_name}` : dataset.table_name;
  const db = dataset.database?.database_name;
  return db ? `${db}: ${table}` : table;
}

export default function WbRowActionModal({
  show,
  rowAction,
  onHide,
  onSaved,
  addDangerToast,
  addSuccessToast,
}: WbRowActionModalProps) {
  const isEditMode = Boolean(rowAction?.id);

  const [actionId, setActionId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState<string>('');
  const [enabled, setEnabled] = useState<boolean>(true);
  const [dataset, setDataset] = useState<DatasetSelectValue | undefined>(
    undefined,
  );

  const [executeUrl, setExecuteUrl] = useState<string>('');
  const [requiredContext, setRequiredContext] = useState<string>('');
  const [inputs, setInputs] = useState<ContextMenuRowActionInput[]>([]);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!show) return;
    setSaving(false);
    setActionId(rowAction?.action_id);
    setTitle(rowAction?.title || '');
    setEnabled(rowAction?.enabled ?? true);
    setExecuteUrl(rowAction?.execute_url || '');

    // required_context is stored as JSON string, but we edit it as comma-separated keys for UX.
    if (rowAction?.required_context) {
      try {
        const parsed = JSON.parse(rowAction.required_context);
        setRequiredContext(
          Array.isArray(parsed) ? parsed.map(String).filter(Boolean).join(', ') : '',
        );
      } catch {
        setRequiredContext('');
      }
    } else {
      setRequiredContext('');
    }

    // inputs is stored as JSON string.
    setInputs(
      normalizeInputs(safeParseJsonArray(rowAction?.inputs)).map(input => ({
        ...input,
        // Ensure stable defaults for missing fields
        name: String(input.name ?? ''),
        type: (input.type as string) || 'string',
        required: Boolean(input.required),
        label: typeof input.label === 'string' ? input.label : undefined,
        help: typeof (input as { help?: unknown }).help === 'string'
          ? ((input as { help: string }).help as string)
          : undefined,
      })),
    );
    setDataset(
      rowAction?.dataset_id
        ? { value: rowAction.dataset_id, label: datasetLabel(rowAction.dataset) }
        : undefined,
    );
  }, [rowAction, show]);

  const canSave =
    !saving &&
    Boolean(actionId?.trim()) &&
    Boolean(dataset?.value && typeof dataset.value === 'number');

  const inputsIssues = useMemo(() => {
    const issues: string[] = [];
    const names = inputs.map(i => i.name?.trim()).filter(Boolean) as string[];
    if (inputs.some(i => !i.name?.trim())) {
      issues.push(t('Each input must have a name'));
    }
    const uniq = new Set(names);
    if (uniq.size !== names.length) {
      issues.push(t('Input names must be unique'));
    }
    return issues;
  }, [inputs]);

  const handleSave = useCallback(async () => {
    if (!canSave || !dataset?.value || !actionId) return;

    setSaving(true);
    try {
      const requiredContextList = requiredContext
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      if (inputsIssues.length > 0) {
        addDangerToast(inputsIssues[0]);
        return;
      }

      const normalizedInputs: ContextMenuRowActionInput[] = inputs
        .map(input => {
          const type = typeof input.type === 'string' ? input.type.trim() : 'string';
          const name = input.name.trim();
          const label = typeof input.label === 'string' && input.label.trim() ? input.label.trim() : undefined;
          const help =
            typeof input.help === 'string' && input.help.trim() ? input.help.trim() : undefined;

          // Normalize numeric fields: InputNumber may return null.
          const min = input.min === null ? undefined : input.min;
          const max = input.max === null ? undefined : input.max;
          const def = input.default === null ? undefined : input.default;

          return {
            ...input,
            name,
            type: type || 'string',
            required: Boolean(input.required),
            label,
            help,
            min: typeof min === 'number' ? min : undefined,
            max: typeof max === 'number' ? max : undefined,
            default: def,
          };
        })
        .filter(input => Boolean(input.name));

      const payload = {
        action_id: actionId,
        title: title.trim() ? title.trim() : null,
        enabled,
        execute_url: executeUrl.trim() ? executeUrl.trim() : null,
        required_context: JSON.stringify(requiredContextList),
        inputs: JSON.stringify(normalizedInputs),
        dataset_id: dataset.value,
      };

      if (isEditMode && rowAction?.id) {
        await SupersetClient.put({
          endpoint: `/api/v1/wb_row_action/${rowAction.id}`,
          body: JSON.stringify(payload),
          headers: { 'Content-Type': 'application/json' },
        });
        addSuccessToast(t('Row action updated'));
      } else {
        await SupersetClient.post({
          endpoint: '/api/v1/wb_row_action/',
          body: JSON.stringify(payload),
          headers: { 'Content-Type': 'application/json' },
        });
        addSuccessToast(t('Row action created'));
      }

      onSaved();
      onHide();
    } catch (error) {
      const clientError = await getClientErrorObject(error);
      addDangerToast(
        clientError.message || clientError.error || t('Failed to save row action'),
      );
    } finally {
      setSaving(false);
    }
  }, [
    actionId,
    addDangerToast,
    addSuccessToast,
    canSave,
    dataset?.value,
    enabled,
    executeUrl,
    inputs,
    inputsIssues,
    isEditMode,
    onHide,
    onSaved,
    requiredContext,
    rowAction?.id,
    title,
  ]);

  const loadDatasets = useCallback(
    (search: string, page: number, pageSize: number) =>
      loadDatasetOptions(search, page, pageSize, []),
    [],
  );

  return (
    <Modal
      show={show}
      onHide={onHide}
      title={isEditMode ? t('Edit row action') : t('Create row action')}
      footer={
        <Space>
          <Button onClick={onHide} disabled={saving}>
            {t('Cancel')}
          </Button>
          <Button buttonStyle="primary" onClick={handleSave} disabled={!canSave} loading={saving}>
            {t('Save')}
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size={16}>
        <FormRow>
          <div>{t('Dataset')}</div>
          <AsyncSelect
            ariaLabel={t('Dataset')}
            value={dataset}
            options={loadDatasets}
            onChange={value => setDataset(value as DatasetSelectValue)}
            optionFilterProps={['table_name', 'schema', 'database_name']}
            placeholder={t('Select a dataset')}
            css={{ width: '100%' }}
          />
        </FormRow>
        <FormRow>
          <div>{t('Action id')}</div>
          <Input
            value={actionId ?? ''}
            onChange={e => setActionId(e.target.value)}
            placeholder={t('Enter an action id')}
            style={{ width: '100%' }}
          />
        </FormRow>
        <FormRow>
          <div>{t('Title (optional)')}</div>
          <Input value={title} onChange={e => setTitle(e.target.value)} style={{ width: '100%' }} />
        </FormRow>
        <FormRow>
          <div>{t('Execute URL')}</div>
          <Input
            value={executeUrl}
            onChange={e => setExecuteUrl(e.target.value)}
            placeholder={t('Example: http://localhost:5055/execute')}
            style={{ width: '100%' }}
          />
        </FormRow>
        <FormRow>
          <div>{t('Required context keys')}</div>
          <Input
            value={requiredContext}
            onChange={e => setRequiredContext(e.target.value)}
            placeholder={t('Example: user_id, order_id')}
            style={{ width: '100%' }}
          />
        </FormRow>
        <FormRow>
          <div>{t('Inputs')}</div>
          <Space direction="vertical" style={{ width: '100%' }} size={8}>
            <InputsCard>
              <InputsHeaderRow>
                <div>{t('Parameters')}</div>
                <Button
                  buttonStyle="secondary"
                  onClick={() =>
                    setInputs(prev => [
                      ...prev,
                      { name: '', type: 'string', required: false },
                    ])
                  }
                >
                  <Icons.PlusOutlined /> {t('Add parameter')}
                </Button>
              </InputsHeaderRow>
              <div className="text-muted">
                {t('Supported types: text (string) and number (int/float).')}
              </div>
            </InputsCard>

            {inputsIssues.length > 0 && (
              <Alert type="warning" showIcon message={inputsIssues[0]} />
            )}

            {inputs.map((input, index) => (
              <InputRow key={`${index}-${input.name}`}>
                <Space direction="vertical" style={{ width: '100%' }} size={12}>
                  <InputRowGrid>
                    <Input
                      value={input.name}
                      onChange={e =>
                        setInputs(prev =>
                          prev.map((it, i) =>
                            i === index ? { ...it, name: e.target.value } : it,
                          ),
                        )
                      }
                      placeholder={t('Name (e.g. bid)')}
                    />
                    <Select
                      ariaLabel={t('Type')}
                      value={input.type as string}
                      options={[
                        { value: 'string', label: t('Text') },
                        { value: 'int', label: t('Number (int)') },
                        { value: 'float', label: t('Number (float)') },
                        { value: 'bool', label: t('Boolean') },
                        { value: 'select', label: t('Select') },
                      ]}
                      onChange={value =>
                        setInputs(prev =>
                          prev.map((it, i) =>
                            i === index ? { ...it, type: String(value) } : it,
                          ),
                        )
                      }
                    />
                    <Space size={8}>
                      <Switch
                        size="small"
                        checked={Boolean(input.required)}
                        onChange={checked =>
                          setInputs(prev =>
                            prev.map((it, i) =>
                              i === index ? { ...it, required: checked } : it,
                            ),
                          )
                        }
                      />
                      <span className="text-muted">{t('Required')}</span>
                    </Space>
                    <Button
                      buttonStyle="link"
                      onClick={() =>
                        setInputs(prev => prev.filter((_, i) => i !== index))
                      }
                    >
                      <Icons.DeleteOutlined />
                    </Button>
                  </InputRowGrid>

                  <Space style={{ width: '100%' }} size={12}>
                    <Input
                      value={input.label ?? ''}
                      onChange={e =>
                        setInputs(prev =>
                          prev.map((it, i) =>
                            i === index ? { ...it, label: e.target.value } : it,
                          ),
                        )
                      }
                      placeholder={t('Label (optional)')}
                      style={{ flex: 1 }}
                    />
                    {input.type === 'int' || input.type === 'float' ? (
                      <InputNumber
                        aria-label={t('Default value')}
                        value={(input.default as number | null | undefined) ?? null}
                        onChange={value =>
                          setInputs(prev =>
                            prev.map((it, i) =>
                              i === index ? { ...it, default: value } : it,
                            ),
                          )
                        }
                        placeholder={t('Default')}
                        style={{ width: 160 }}
                      />
                    ) : input.type === 'bool' ? (
                      <Space size={8}>
                        <Switch
                          size="small"
                          checked={Boolean(input.default)}
                          onChange={checked =>
                            setInputs(prev =>
                              prev.map((it, i) =>
                                i === index ? { ...it, default: checked } : it,
                              ),
                            )
                          }
                        />
                        <span className="text-muted">{t('Default')}</span>
                      </Space>
                    ) : (
                      <Input
                        value={typeof input.default === 'string' ? input.default : ''}
                        onChange={e =>
                          setInputs(prev =>
                            prev.map((it, i) =>
                              i === index ? { ...it, default: e.target.value } : it,
                            ),
                          )
                        }
                        placeholder={t('Default (optional)')}
                        style={{ width: 220 }}
                      />
                    )}
                  </Space>

                  <Input.TextArea
                    value={input.help ?? ''}
                    onChange={e =>
                      setInputs(prev =>
                        prev.map((it, i) =>
                          i === index ? { ...it, help: e.target.value } : it,
                        ),
                      )
                    }
                    placeholder={t('Help text (optional)')}
                    autoSize={{ minRows: 2, maxRows: 4 }}
                  />
                </Space>
              </InputRow>
            ))}

            {inputs.length === 0 && (
              <Alert
                type="info"
                showIcon
                message={t('No parameters')}
                description={t(
                  'Add parameters if you want the user to enter additional values when running this action.',
                )}
              />
            )}
          </Space>
        </FormRow>
        <FormRow>
          <div>{t('Enabled')}</div>
          <Switch checked={enabled} onChange={setEnabled} size="small" />
        </FormRow>
      </Space>
    </Modal>
  );
}


