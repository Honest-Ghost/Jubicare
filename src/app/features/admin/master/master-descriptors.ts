/** Entity descriptors for the generic master CRUD page (AD-14, AD-18…AD-23). */
import type { MasterEntity, MasterRow } from '@contracts';
import type { LocationKey } from '@shared/forms/cascading-location-select.component';
import type { FilterField } from '@shared/ui/filter-bar.component';
import type { TableColumn } from '@shared/ui/table.types';

export interface MasterDescriptor {
  readonly entity: MasterEntity;
  /** Plural title, e.g. "State" → header "State List (Total : N)". */
  readonly title: string;
  readonly singular: string;
  readonly columns: readonly TableColumn<MasterRow>[];
  readonly filters: readonly FilterField[];
  /** Location levels shown in the form; the last one is the direct parent sent to the API. */
  readonly parentLevels: readonly LocationKey[];
  readonly section: string;
}

const id = (header: string): TableColumn<MasterRow> => ({ key: 'id', header, cell: (r) => r.id });
const name = (header: string): TableColumn<MasterRow> => ({
  key: 'name',
  header,
  cell: (r) => r.name,
  primary: true,
});
const stateCol: TableColumn<MasterRow> = {
  key: 'stateName',
  header: 'State Name',
  cell: (r) => r.stateName,
};
const districtCol: TableColumn<MasterRow> = {
  key: 'districtName',
  header: 'District Name',
  cell: (r) => r.districtName,
};
const blockCol: TableColumn<MasterRow> = {
  key: 'blockName',
  header: 'Block Name',
  cell: (r) => r.blockName,
};
const nameFilter: FilterField = { kind: 'text', key: 'q', label: 'Name' };

export const MASTER_DESCRIPTORS: Readonly<Partial<Record<MasterEntity, MasterDescriptor>>> = {
  states: {
    entity: 'states',
    title: 'State',
    singular: 'State',
    section: 'Master',
    columns: [id('State Code'), name('Name')],
    filters: [nameFilter],
    parentLevels: [],
  },
  districts: {
    entity: 'districts',
    title: 'District',
    singular: 'District',
    section: 'Master',
    columns: [id('District Code'), name('Name'), stateCol],
    filters: [{ kind: 'location', levels: ['stateId'] }, nameFilter],
    parentLevels: ['stateId'],
  },
  blocks: {
    entity: 'blocks',
    title: 'Block',
    singular: 'Block',
    section: 'Master',
    columns: [id('Block Code'), name('Name'), districtCol, stateCol],
    filters: [{ kind: 'location', levels: ['stateId', 'districtId'] }, nameFilter],
    parentLevels: ['stateId', 'districtId'],
  },
  villages: {
    entity: 'villages',
    title: 'Village',
    singular: 'Village',
    section: 'Master',
    columns: [id('Village ID'), name('Name'), blockCol, districtCol, stateCol],
    filters: [{ kind: 'location', levels: ['stateId', 'districtId', 'blockId'] }, nameFilter],
    parentLevels: ['stateId', 'districtId', 'blockId'],
  },
  diseases: {
    entity: 'diseases',
    title: 'Disease',
    singular: 'Disease',
    section: 'Master',
    columns: [id('Disease ID'), name('Disease Name')],
    filters: [nameFilter],
    parentLevels: [],
  },
  symptoms: {
    entity: 'symptoms',
    title: 'Symptom',
    singular: 'Symptom',
    section: 'Master',
    columns: [id('Symptom ID'), name('Symptom Name')],
    filters: [nameFilter],
    parentLevels: [],
  },
  medicines: {
    entity: 'medicines',
    title: 'Medicine',
    singular: 'Medicine',
    section: 'Line Listing',
    columns: [{ key: 'sno', header: 'S.No.', cell: (r) => r.id }, name('Name')],
    filters: [{ kind: 'text', key: 'q', label: 'Medicine Name' }],
    parentLevels: [],
  },
};

export const MASTER_ROUTE_ENTITIES: readonly MasterEntity[] = [
  'states',
  'districts',
  'blocks',
  'villages',
  'diseases',
  'symptoms',
];
