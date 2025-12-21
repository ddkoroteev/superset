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
import { useCallback, useMemo, ReactNode } from 'react';
import rison from 'rison';
import {
  t,
  JsonResponse,
  ClientErrorObject,
  getClientErrorObject,
} from '@superset-ui/core';
import { AsyncSelect } from '@superset-ui/core/components';
import { cachedSupersetGet } from 'src/utils/cachedSupersetGet';
import {
  Dataset,
  DatasetSelectLabel,
} from 'src/features/datasets/DatasetSelectLabel';

interface DatasetSelectProps {
  onChange: (value: { label: string; value: number }) => void;
  value?: { label: string; value: number };
  excludeDatasetIds?: number[];
}

const getErrorMessage = ({ error, message }: ClientErrorObject) => {
  let errorText = message || error || t('An error has occurred');
  if (message === 'Forbidden') {
    errorText = t('You do not have permission to edit this dashboard');
  }
  return errorText;
};

export const loadDatasetOptions = async (
  search: string,
  page: number,
  pageSize: number,
  excludeDatasetIds: number[] = [],
) => {
  const columns = ['id', 'table_name', 'database.database_name', 'schema'];

  const fetchByColumn = async (col: string) => {
    const query = rison.encode({
      columns,
      filters: [{ col, opr: 'ct', value: search }],
      page,
      page_size: pageSize,
      order_column: 'table_name',
      order_direction: 'asc',
    });
    return cachedSupersetGet({
      endpoint: `/api/v1/dataset/?q=${query}`,
    });
  };

  const fetchDatabaseIdsByName = async (term: string) => {
    const query = rison.encode({
      columns: ['id', 'database_name'],
      filters: [{ col: 'database_name', opr: 'ct', value: term }],
      page: 0,
      page_size: 10,
      order_column: 'database_name',
      order_direction: 'asc',
    });
    const resp = await cachedSupersetGet({
      endpoint: `/api/v1/database/?q=${query}`,
    });
    const ids = (resp.json?.result ?? [])
      .map((item: { id?: number }) => item.id)
      .filter((id: unknown): id is number => typeof id === 'number');
    return ids;
  };

  const fetchByDatabaseId = async (databaseId: number) => {
    const query = rison.encode({
      columns,
      filters: [{ col: 'database', opr: 'rel_o_m', value: databaseId }],
      page,
      page_size: pageSize,
      order_column: 'table_name',
      order_direction: 'asc',
    });
    return cachedSupersetGet({
      endpoint: `/api/v1/dataset/?q=${query}`,
    });
  };

  try {
    const trimmed = search.trim();
    const responses: JsonResponse[] = [];

    if (!trimmed) {
      responses.push(await fetchByColumn('table_name'));
    } else {
      // Users often search by schema or database/connection name, not only by table_name.
      // The dataset API does not allow filtering by `database.database_name`, so we
      // resolve databases via the database API and then fetch datasets by relation.
      const datasetPromises = [fetchByColumn('table_name'), fetchByColumn('schema')];
      const databaseIdsPromise = fetchDatabaseIdsByName(trimmed).catch(() => []);

      responses.push(...(await Promise.all(datasetPromises)));

      const databaseIds = await databaseIdsPromise;
      if (databaseIds.length) {
        const datasetByDbResponses = await Promise.all(
          databaseIds.slice(0, 3).map(fetchByDatabaseId),
        );
        responses.push(...datasetByDbResponses);
      }
    }

    const byId = new Map<number, Dataset>();
    const counts: number[] = [];
    responses.forEach((resp: JsonResponse) => {
      counts.push(resp.json.count ?? 0);
      resp.json.result.forEach((item: Dataset) => {
        byId.set(item.id, item);
      });
    });

    const filteredResult = Array.from(byId.values())
      .filter(item => !excludeDatasetIds.includes(item.id))
      .sort((a, b) => (a.table_name || '').localeCompare(b.table_name || ''));

    const list: {
      label: string | ReactNode;
      value: string | number;
      table_name: string;
      schema?: string;
      database_name?: string;
    }[] = filteredResult.map((item: Dataset) => ({
      ...item,
      label: DatasetSelectLabel(item),
      value: item.id,
      table_name: item.table_name,
      schema: item.schema,
      database_name: item.database?.database_name,
    }));

    return {
      data: list,
      // Best-effort: avoid undercounting (used only for async pagination UX).
      totalCount: Math.max(...counts, 0),
    };
  } catch (error) {
    const errorMessage = getErrorMessage(await getClientErrorObject(error));
    throw new Error(errorMessage);
  }
};

const DatasetSelect = ({
  onChange,
  value,
  excludeDatasetIds = [],
}: DatasetSelectProps) => {
  const loadDatasetOptionsCallback = useCallback(
    (search: string, page: number, pageSize: number) =>
      loadDatasetOptions(search, page, pageSize, excludeDatasetIds),
    [excludeDatasetIds],
  );

  return (
    <AsyncSelect
      ariaLabel={t('Dataset')}
      value={value}
      options={loadDatasetOptionsCallback}
      onChange={onChange}
      optionFilterProps={['table_name', 'schema', 'database_name']}
      notFoundContent={t('No compatible datasets found')}
      placeholder={t('Select a dataset')}
    />
  );
};

const MemoizedSelect = (props: DatasetSelectProps) =>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => <DatasetSelect {...props} />, []);

export default MemoizedSelect;
