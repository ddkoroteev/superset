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

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ContextMenuRowAction,
  ContextMenuRowActionInput,
  SupersetClient,
  t,
} from '@superset-ui/core';
import {
  Button,
  Form,
  FormItem,
  Input,
  Modal,
  Select,
  Space,
} from '@superset-ui/core/components';
import { InputNumber } from '@superset-ui/core/components/Input';
import { Switch } from '@superset-ui/core/components/Switch';
import { useToasts } from 'src/components/MessageToasts/withToasts';

type ExecuteActionResponse = {
  ok?: boolean;
  message?: string;
  error_code?: string;
};

function getInitialValue(input: ContextMenuRowActionInput): unknown {
  if (input.default !== undefined) return input.default;
  if (input.type === 'bool') return false;
  return undefined;
}

function getInputLabel(input: ContextMenuRowActionInput): string {
  return input.label?.trim() || input.name;
}

export type RowActionModalProps = {
  show: boolean;
  rowAction?: ContextMenuRowAction;
  onHide: () => void;
};

export function RowActionModal({ show, rowAction, onHide }: RowActionModalProps) {
  const { addDangerToast, addSuccessToast } = useToasts();
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputs = useMemo(
    () => (rowAction?.inputs ? rowAction.inputs : []),
    [rowAction?.inputs],
  );

  const initialValues = useMemo(() => {
    const values: Record<string, unknown> = {};
    inputs.forEach(input => {
      values[input.name] = getInitialValue(input);
    });
    return values;
  }, [inputs]);

  useEffect(() => {
    if (!show) return;
    form.setFieldsValue(initialValues);
  }, [form, initialValues, show]);

  const close = useCallback(() => {
    if (isSubmitting) return;
    form.resetFields();
    onHide();
  }, [form, isSubmitting, onHide]);

  const handleSubmit = useCallback(async () => {
    if (!rowAction) return;
    try {
      const values = (await form.validateFields()) as Record<string, unknown>;
      setIsSubmitting(true);

      const rawExecuteUrl = rowAction.execute_url?.trim();
      if (!rawExecuteUrl) {
        addDangerToast(t('Execute URL is not configured'));
        return;
      }
      const executeUrl = rawExecuteUrl;
      const isAbsolute =
        executeUrl.startsWith('http://') || executeUrl.startsWith('https://');
      const requestBody = JSON.stringify({
        action_id: rowAction.action_id,
        context: rowAction.context,
        inputs: values,
      });

      let payload: ExecuteActionResponse = {};
      if (isAbsolute) {
        // SupersetClient is configured with fetch `mode: same-origin` by default,
        // so it cannot be used to call external services (different origin/port).
        // Use fetch with CORS for absolute URLs.
        const resp = await fetch(executeUrl, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: requestBody,
        });
        const json = await resp.json().catch(() => ({}));
        payload = (json ?? {}) as ExecuteActionResponse;
        if (!resp.ok && !payload.message) {
          payload = { ...payload, message: t('Action failed') };
        }
      } else {
        const requestTarget = {
          endpoint: executeUrl.startsWith('/') ? executeUrl : `/${executeUrl}`,
        };
        const response = await SupersetClient.post({
          ...requestTarget,
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });
        payload = (response.json ?? {}) as ExecuteActionResponse;
      }

      if (payload.ok) {
        addSuccessToast(payload.message || t('Action executed'));
        close();
      } else {
        addDangerToast(payload.message || t('Action failed'));
      }
    } catch (error) {
      // validateFields throws, and network errors can also land here.
      if ((error as { errorFields?: unknown })?.errorFields) {
        return;
      }
      addDangerToast(t('Failed to execute action'));
    } finally {
      setIsSubmitting(false);
    }
  }, [addDangerToast, addSuccessToast, close, form, rowAction]);

  const renderField = (input: ContextMenuRowActionInput) => {
    const rules = input.required
      ? [{ required: true, message: t('Required') }]
      : undefined;
    const extraHelp = input.help?.trim() ? input.help.trim() : undefined;

    if (input.type === 'int' || input.type === 'float') {
      return (
        <FormItem
          key={input.name}
          name={input.name}
          label={getInputLabel(input)}
          rules={rules}
          extra={extraHelp}
        >
          <InputNumber
            aria-label={getInputLabel(input)}
            min={input.min}
            max={input.max}
            step={input.type === 'int' ? 1 : undefined}
            style={{ width: '100%' }}
          />
        </FormItem>
      );
    }

    if (input.type === 'bool') {
      return (
        <FormItem
          key={input.name}
          name={input.name}
          label={getInputLabel(input)}
          valuePropName="checked"
          rules={rules}
          extra={extraHelp}
        >
          <Switch />
        </FormItem>
      );
    }

    if (input.type === 'select' && input.options?.length) {
      return (
        <FormItem
          key={input.name}
          name={input.name}
          label={getInputLabel(input)}
          rules={rules}
          extra={extraHelp}
        >
          <Select
            ariaLabel={getInputLabel(input)}
            options={input.options.map(opt => ({
              value: opt.value,
              label: opt.label ?? String(opt.value),
            }))}
          />
        </FormItem>
      );
    }

    // default: string input
    return (
      <FormItem
        key={input.name}
        name={input.name}
        label={getInputLabel(input)}
        rules={rules}
        extra={extraHelp}
      >
        <Input aria-label={getInputLabel(input)} />
      </FormItem>
    );
  };

  return (
    <Modal
      show={show}
      onHide={close}
      title={rowAction?.title || rowAction?.action_id || t('Action')}
      footer={
        <Space>
          <Button onClick={close} disabled={isSubmitting}>
            {t('Cancel')}
          </Button>
          <Button buttonStyle="primary" onClick={handleSubmit} loading={isSubmitting}>
            {t('Run')}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        {inputs.length ? (
          inputs.map(renderField)
        ) : (
          <div>{t('No parameters')}</div>
        )}
      </Form>
    </Modal>
  );
}


