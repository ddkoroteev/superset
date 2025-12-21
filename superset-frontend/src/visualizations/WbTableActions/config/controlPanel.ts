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

import { t } from '@superset-ui/core';
import type { ControlPanelConfig, ControlPanelState } from '@superset-ui/chart-controls';

// NOTE: we intentionally reuse the base Table control panel and only append
// an extra section. This keeps behavior aligned with upstream and avoids
// duplicating 800+ LOC of Table controls.
// eslint-disable-next-line import/no-named-as-default
import baseControlPanel from '../../../../plugins/plugin-chart-table/src/controlPanel';

export const controlPanel: ControlPanelConfig = {
  ...baseControlPanel,
  controlPanelSections: [
    ...(baseControlPanel.controlPanelSections ?? []),
    {
      label: t('Row actions'),
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'wb_row_actions',
            config: {
              type: 'CollectionControl',
              label: t('Actions'),
              description: t(
                'Configure actions available from the row context menu in Dashboard view.',
              ),
              renderTrigger: true,
              controlName: 'WbRowActionControl',
              mapStateToProps: (state: Partial<ControlPanelState>) => ({
                datasource: state.datasource,
                controls: state.controls,
                exploreState: state,
                form_data: state.form_data,
              }),
            },
          },
        ],
      ],
    },
  ],
};


