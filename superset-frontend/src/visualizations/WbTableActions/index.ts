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

import { Behavior, ChartMetadata, ChartPlugin, t } from '@superset-ui/core';
// eslint-disable-next-line import/no-named-as-default
import buildQuery from '../../../plugins/plugin-chart-table/src/buildQuery';
import example1 from '../../../plugins/plugin-chart-table/src/images/Table.jpg';
import example1Dark from '../../../plugins/plugin-chart-table/src/images/Table-dark.jpg';
import example2 from '../../../plugins/plugin-chart-table/src/images/Table2.jpg';
import example2Dark from '../../../plugins/plugin-chart-table/src/images/Table2-dark.jpg';
import example3 from '../../../plugins/plugin-chart-table/src/images/Table3.jpg';
import example3Dark from '../../../plugins/plugin-chart-table/src/images/Table3-dark.jpg';
import thumbnail from '../../../plugins/plugin-chart-table/src/images/thumbnail.png';
import thumbnailDark from '../../../plugins/plugin-chart-table/src/images/thumbnail-dark.png';

import { controlPanel } from './config/controlPanel';
import { transformProps } from './config/transformProps';
import { WB_TABLE_ACTIONS_VIZ_TYPE, WbTableActionsFormData } from './types';

const metadata = new ChartMetadata({
  behaviors: [Behavior.InteractiveChart, Behavior.DrillToDetail, Behavior.DrillBy],
  category: t('Table'),
  canBeAnnotationTypes: ['EVENT', 'INTERVAL'],
  description: t(
    'Table visualization with configurable row actions in the dashboard context menu.',
  ),
  exampleGallery: [
    { url: example1, urlDark: example1Dark },
    { url: example2, urlDark: example2Dark },
    { url: example3, urlDark: example3Dark },
  ],
  name: t('Table (row actions)'),
  tags: [t('Tabular'), t('Interactive')],
  thumbnail,
  thumbnailDark,
});

export default class WbTableActionsChartPlugin extends ChartPlugin<WbTableActionsFormData> {
  constructor() {
    super({
      loadChart: () => import('../../../plugins/plugin-chart-table/src/TableChart'),
      metadata,
      transformProps,
      controlPanel,
      buildQuery,
    });
  }
}

export { WB_TABLE_ACTIONS_VIZ_TYPE };


