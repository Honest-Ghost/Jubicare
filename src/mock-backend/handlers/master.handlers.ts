/** Master data handlers (04 §2). */
import type { MasterRow } from '@contracts/schemas/master';
import type { CsvColumn } from '../lib/csv';
import { toId } from '../lib/text';
import * as master from '../services/master.service';
import { listResult } from './list-result';
import { json, type HandlerMap } from './types';

const CSV_COLUMNS: readonly CsvColumn<MasterRow>[] = [
  { header: 'ID', value: (r) => r.id },
  { header: 'Name', value: (r) => r.name },
  { header: 'Block Name', value: (r) => r.blockName },
  { header: 'District Name', value: (r) => r.districtName },
  { header: 'State Name', value: (r) => r.stateName },
];

export const masterHandlers: HandlerMap = {
  masterList: async ({ db, params, query }) => {
    const rows = await master.listMaster(db, params.entity, query);
    return listResult(rows, query, { entity: params.entity, columns: CSV_COLUMNS });
  },
  masterCreate: async ({ db, params, body }) =>
    json(await master.createMaster(db, params.entity, body)),
  masterUpdate: async ({ db, params, body }) =>
    json(await master.updateMaster(db, params.entity, toId(params.id), body)),
  masterOptions: async ({ db, params, query, auth }) =>
    json(await master.masterOptions(db, params.entity, query, auth)),
  masterBundle: async ({ db, auth }) => json(await master.masterBundle(db, auth)),
};
