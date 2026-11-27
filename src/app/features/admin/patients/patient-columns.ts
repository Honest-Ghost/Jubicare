/** Patient-shaped columns shared by AD-02, AD-24 and AD-16. */
import { GENDER_LABELS, type PatientRow } from '@contracts';
import { formatDate } from '@core/util/date';
import type { TableColumn } from '@shared/ui/table.types';

const address = (r: {
  villageName: string;
  blockName: string;
  districtName: string;
  stateName: string;
}) => [r.villageName, r.blockName, r.districtName, r.stateName].filter(Boolean).join(', ');

export const PATIENT_COLUMNS: readonly TableColumn<PatientRow>[] = [
  { key: 'displayId', header: 'Patient ID', cell: (r) => r.displayId },
  { key: 'uniqueCode', header: 'Unique Code', cell: (r) => r.uniqueCode },
  { key: 'name', header: 'Name', cell: (r) => r.name, primary: true, avatar: true },
  { key: 'age', header: 'Age', cell: (r) => r.ageYears },
  { key: 'sex', header: 'Sex', cell: (r) => GENDER_LABELS[r.gender] },
  { key: 'date', header: 'Appointment Date', cell: (r) => formatDate(r.latestAppointmentDate) },
  { key: 'address', header: 'Address', cell: address },
  { key: 'symptoms', header: 'Symptoms', chips: (r) => r.symptoms },
  { key: 'diseases', header: 'Disease', chips: (r) => r.diseases },
  { key: 'medicines', header: 'Medicine', chips: (r) => r.medicines },
  { key: 'contact', header: 'Contact No.', cell: (r) => r.contactNo },
  { key: 'addedBy', header: 'Added By', cell: (r) => r.addedBy },
];
