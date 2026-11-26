/** Offline cache `jubicare-offline` (02 §9): master bundle + scoped patients/appointments snapshot. */
import Dexie, { type Table } from 'dexie';
import type { AppointmentRow, MasterBundle, PatientRow } from '@contracts';

export interface MetaEntry {
  readonly key: string;
  readonly value: string;
}

export class OfflineDb extends Dexie {
  masterBundle!: Table<MasterBundle & { key: string }, string>;
  patients!: Table<PatientRow, string>;
  appointments!: Table<AppointmentRow, string>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super('jubicare-offline');
    this.version(1).stores({
      masterBundle: 'key',
      patients: 'id, name, contactNo, uniqueCode',
      appointments: 'id, patientId',
      meta: 'key',
    });
  }
}
