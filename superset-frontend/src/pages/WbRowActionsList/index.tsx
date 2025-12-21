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

import { useCallback, useMemo, useState } from 'react';
import { t, SupersetClient } from '@superset-ui/core';
import withToasts from 'src/components/MessageToasts/withToasts';
import SubMenu, { SubMenuProps } from 'src/features/home/SubMenu';
import { DeleteModal } from '@superset-ui/core/components';
import { useListViewResource } from 'src/views/CRUD/hooks';
import { createErrorHandler } from 'src/views/CRUD/utils';
import {
  ListView,
  ListViewActionsBar,
  ModifiedInfo,
  type ListViewActionProps,
} from 'src/components';
import { Icons } from '@superset-ui/core/components/Icons';

import WbRowActionModal from 'src/features/wbRowActions/WbRowActionModal';
import { WbRowAction } from 'src/features/wbRowActions/types';

const PAGE_SIZE = 25;

interface WbRowActionsListProps {
  addDangerToast: (msg: string) => void;
  addSuccessToast: (msg: string) => void;
}

function datasetDisplay(rowAction: WbRowAction): string {
  const dataset = rowAction.dataset;
  if (!dataset) return String(rowAction.dataset_id);
  const table = dataset.schema ? `${dataset.schema}.${dataset.table_name}` : dataset.table_name;
  const db = dataset.database?.database_name;
  return db ? `${db}: ${table}` : table;
}

function WbRowActionsList({ addDangerToast, addSuccessToast }: WbRowActionsListProps) {
  const {
    state: {
      loading,
      resourceCount: rowActionsCount,
      resourceCollection: rowActions,
    },
    hasPerm,
    fetchData,
    refreshData,
  } = useListViewResource<WbRowAction>('wb_row_action', t('Row actions'), addDangerToast);

  const canWrite = hasPerm('can_write');

  const [modalOpen, setModalOpen] = useState(false);
  const [currentRowAction, setCurrentRowAction] = useState<WbRowAction | null>(null);
  const [rowActionDeleting, setRowActionDeleting] = useState<WbRowAction | null>(null);

  const handleDelete = useCallback(
    (rowAction: WbRowAction) => {
      SupersetClient.delete({
        endpoint: `/api/v1/wb_row_action/${rowAction.id}`,
      }).then(
        () => {
          addSuccessToast(t('Deleted'));
          setRowActionDeleting(null);
          refreshData();
        },
        createErrorHandler(errMsg =>
          addDangerToast(t('There was an issue deleting this row action: %s', errMsg)),
        ),
      );
    },
    [addDangerToast, addSuccessToast, refreshData],
  );

  const initialSort = [{ id: 'action_id', desc: false }];

  const columns = useMemo(
    () => [
      {
        accessor: 'action_id',
        Header: t('Action id'),
        size: 'xl',
        id: 'action_id',
      },
      {
        accessor: 'title',
        Header: t('Title'),
        size: 'xl',
        id: 'title',
      },
      {
        Cell: ({ row: { original } }: any) => datasetDisplay(original),
        Header: t('Dataset'),
        size: 'xxl',
        id: 'dataset',
        disableSortBy: true,
      },
      {
        Cell: ({
          row: {
            original: {
              changed_on_delta_humanized: changedOn,
              changed_by: changedBy,
            },
          },
        }: any) => <ModifiedInfo date={changedOn} user={changedBy} />,
        Header: t('Last modified'),
        accessor: 'changed_on_delta_humanized',
        size: 'lg',
        disableSortBy: true,
        id: 'changed_on_delta_humanized',
      },
      {
        Cell: ({ row: { original } }: any) => {
          const actions = [
            canWrite
              ? {
                  label: 'edit-action',
                  tooltip: t('Edit'),
                  placement: 'bottom',
                  icon: 'EditOutlined',
                  onClick: () => {
                    setCurrentRowAction(original);
                    setModalOpen(true);
                  },
                }
              : null,
            canWrite
              ? {
                  label: 'delete-action',
                  tooltip: t('Delete'),
                  placement: 'bottom',
                  icon: 'DeleteOutlined',
                  onClick: () => setRowActionDeleting(original),
                }
              : null,
          ].filter(Boolean);

          return <ListViewActionsBar actions={actions as ListViewActionProps[]} />;
        },
        Header: t('Actions'),
        id: 'actions',
        disableSortBy: true,
        hidden: !canWrite,
        size: 'lg',
      },
    ],
    [canWrite],
  );

  const subMenuButtons: SubMenuProps['buttons'] = [];
  if (canWrite) {
    subMenuButtons.push({
      name: t('Row action'),
      icon: <Icons.PlusOutlined iconSize="m" data-test="add-wb-row-action" />,
      buttonStyle: 'primary',
      onClick: () => {
        setCurrentRowAction(null);
        setModalOpen(true);
      },
    });
  }

  return (
    <>
      <SubMenu name={t('Row actions')} buttons={subMenuButtons} />

      <WbRowActionModal
        show={modalOpen}
        rowAction={currentRowAction}
        onHide={() => setModalOpen(false)}
        onSaved={() => refreshData()}
        addDangerToast={addDangerToast}
        addSuccessToast={addSuccessToast}
      />

      {rowActionDeleting && (
        <DeleteModal
          description={t('This action will permanently delete the row action.')}
          onConfirm={() => handleDelete(rowActionDeleting)}
          onHide={() => setRowActionDeleting(null)}
          open
          title={t('Delete row action?')}
        />
      )}

      <ListView<WbRowAction>
        className="wb-row-actions-list-view"
        columns={columns}
        count={rowActionsCount}
        data={rowActions}
        fetchData={fetchData}
        initialSort={initialSort}
        loading={loading}
        pageSize={PAGE_SIZE}
        addDangerToast={addDangerToast}
        addSuccessToast={addSuccessToast}
        refreshData={refreshData}
      />
    </>
  );
}

export default withToasts(WbRowActionsList);



