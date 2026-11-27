/** Per-role configuration for the one staff architecture (AD-05…AD-13). */
import {
  STAFF_STATUS_LABELS,
  toOptions,
  type StaffPatientRow,
  type StaffRole,
  type StaffRoleSlug,
  type StaffRow,
} from '@contracts';
import { PATHS } from '@core/config/app-paths';
import { formatDate } from '@core/util/date';
import type { FilterField } from '@shared/ui/filter-bar.component';
import type { TableColumn } from '@shared/ui/table.types';

export interface StaffRoleConfig {
  readonly slug: StaffRoleSlug;
  readonly role: StaffRole;
  readonly title: string;
  readonly basePath: string;
  readonly listColumns: readonly TableColumn<StaffRow>[];
  readonly listFilters: readonly FilterField[];
  readonly canResetPassword: boolean;
  readonly fields: {
    registration: boolean;
    degree: boolean;
    signature: boolean;
    profileImage: boolean;
    accessLists: boolean;
  };
  /** `cases` = AD-07/AD-13 tiles + pending + patients; `registered` = AD-10 registered patients. */
  readonly summaryKind: 'cases' | 'registered';
  readonly patientColumns: readonly TableColumn<StaffPatientRow>[];
}

const sno: TableColumn<StaffRow> = { key: 'sno', header: 'S.No.', cell: (r) => r.id };
const name: TableColumn<StaffRow> = {
  key: 'name',
  header: 'Name',
  cell: (r) => r.fullName,
  primary: true,
  avatar: true,
};
const contact: TableColumn<StaffRow> = {
  key: 'contact',
  header: 'Contact No.',
  cell: (r) => r.contactNo,
};
const address: TableColumn<StaffRow> = {
  key: 'address',
  header: 'Address',
  cell: (r) => r.address,
};
const state: TableColumn<StaffRow> = { key: 'state', header: 'State', cell: (r) => r.stateName };
const district: TableColumn<StaffRow> = {
  key: 'district',
  header: 'District',
  cell: (r) => r.districtName,
};
const location: FilterField = { kind: 'location', levels: ['stateId', 'districtId'] };
const statusFilter: FilterField = {
  kind: 'select',
  key: 'status',
  label: 'Status',
  options: toOptions(STAFF_STATUS_LABELS),
};

const pName: TableColumn<StaffPatientRow> = {
  key: 'name',
  header: 'Patient Name',
  cell: (r) => r.name,
  link: (r) => `${PATHS.admin.patients}/${r.patientId}`,
  primary: true,
  avatar: true,
};
const pCode: TableColumn<StaffPatientRow> = {
  key: 'code',
  header: 'Unique Code',
  cell: (r) => r.uniqueCode,
};
const pContact: TableColumn<StaffPatientRow> = {
  key: 'contact',
  header: 'Contact No.',
  cell: (r) => r.contactNo,
};
const patientLink = (r: StaffPatientRow) => `${PATHS.admin.patients}/${r.patientId}`;

export const STAFF_CONFIG: Readonly<Record<StaffRoleSlug, StaffRoleConfig>> = {
  doctors: {
    slug: 'doctors',
    role: 'DOCTOR',
    title: 'Doctor',
    basePath: PATHS.admin.doctors,
    canResetPassword: true,
    summaryKind: 'cases',
    fields: {
      registration: true,
      degree: true,
      signature: true,
      profileImage: true,
      accessLists: false,
    },
    listColumns: [
      { key: 'reg', header: 'Registration No.', cell: (r) => r.registrationNo },
      name,
      contact,
      address,
      { key: 'status', header: 'Doctor Status', badge: (r) => r.status },
      {
        key: 'patients',
        header: 'No. of Patient',
        cell: (r) => r.patientCount ?? 0,
        link: (r) => `${PATHS.admin.doctors}/${r.id}`,
        align: 'end',
      },
    ],
    listFilters: [location, { kind: 'text', key: 'q', label: 'Name' }, statusFilter],
    patientColumns: [
      { key: 'name', header: 'Name', cell: (r) => r.name, link: patientLink, primary: true },
      { key: 'symptoms', header: 'Symptoms', chips: (r) => r.symptoms },
      { key: 'diseases', header: 'Disease', chips: (r) => r.diseases },
    ],
  },
  counsellors: {
    slug: 'counsellors',
    role: 'COUNSELLOR',
    title: 'Counsellor',
    basePath: PATHS.admin.counsellors,
    canResetPassword: true,
    summaryKind: 'registered',
    fields: {
      registration: false,
      degree: false,
      signature: true,
      profileImage: false,
      accessLists: false,
    },
    listColumns: [
      sno,
      name,
      contact,
      address,
      state,
      district,
      { key: 'status', header: 'Status', badge: (r) => r.status },
    ],
    listFilters: [location, { kind: 'text', key: 'q', label: 'Name' }, statusFilter],
    patientColumns: [
      pCode,
      pName,
      pContact,
      { key: 'state', header: 'State', cell: (r) => r.stateName },
      { key: 'district', header: 'District', cell: (r) => r.districtName },
      { key: 'date', header: 'Registration Date', cell: (r) => formatDate(r.registrationDate) },
    ],
  },
  pharmacists: {
    slug: 'pharmacists',
    role: 'PHARMACIST',
    title: 'Pharmacist',
    basePath: PATHS.admin.pharmacists,
    canResetPassword: false,
    summaryKind: 'cases',
    fields: {
      registration: false,
      degree: false,
      signature: false,
      profileImage: true,
      accessLists: true,
    },
    listColumns: [sno, name, contact, address, state, district],
    listFilters: [location, { kind: 'text', key: 'q', label: 'Applicant' }],
    patientColumns: [
      pCode,
      pName,
      pContact,
      { key: 'location', header: 'Location', cell: (r) => r.location },
    ],
  },
};

/** Pending-case table (AD-07/AD-13): Name, Location, BP. */
export const PENDING_COLUMNS: readonly TableColumn<StaffPatientRow>[] = [
  { key: 'name', header: 'Name', cell: (r) => r.name, link: patientLink, primary: true },
  { key: 'location', header: 'Location', cell: (r) => r.location },
  { key: 'bp', header: 'BP', cell: (r) => r.bp ?? 'NA' },
];
