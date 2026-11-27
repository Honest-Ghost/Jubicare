/** Staff, families, patients and report handlers (04 §3–4). */
import { paginate } from '../lib/pagination';
import { toId } from '../lib/text';
import * as families from '../services/family.service';
import * as patients from '../services/patient.service';
import * as insights from '../services/staff-insights.service';
import * as staff from '../services/staff.service';
import { PATIENT_COLUMNS, PATIENT_REPORT_COLUMNS, STAFF_COLUMNS } from './csv-columns';
import { listResult } from './list-result';
import { json, type HandlerMap } from './types';

export const peopleHandlers: HandlerMap = {
  staffList: async ({ db, auth, params, query }) =>
    listResult(await staff.listStaff(db, auth, params.role, query), query, {
      entity: params.role,
      columns: STAFF_COLUMNS,
    }),
  staffCreate: async ({ db, auth, params, body }) =>
    json(await staff.createStaff(db, auth, params.role, body)),
  staffDetail: async ({ db, auth, params }) =>
    json(
      await staff.toStaffDetail(
        db,
        auth,
        await staff.staffOfRole(db, auth, params.role, toId(params.id)),
      ),
    ),
  staffUpdate: async ({ db, auth, params, body }) =>
    json(await staff.updateStaff(db, auth, params.role, toId(params.id), body)),
  staffResetPassword: async ({ db, auth, params, body }) => {
    await staff.resetPassword(db, auth, params.role, toId(params.id), body.newPassword);
    return json(null);
  },
  staffSummary: async ({ db, auth, params }) =>
    json(await insights.staffSummary(db, auth, params.role, toId(params.id))),
  staffPatients: async ({ db, auth, params, query }) =>
    listResult(await insights.staffPatients(db, auth, params.role, toId(params.id), query), query),
  doctorOptions: async ({ db, auth }) => json(await insights.doctorOptions(db, auth)),
  familyCreate: async ({ db, auth, body }) => json(await families.registerFamily(db, auth, body)),
  familyList: async ({ db, auth, query }) =>
    listResult(await families.listFamilies(db, auth, query), query),
  patientList: async ({ db, auth, query }) => {
    const csv =
      auth.user.role === 'ADMIN' ? { entity: 'patients', columns: PATIENT_COLUMNS } : undefined;
    return listResult(await patients.listPatients(db, auth, query), query, csv);
  },
  patientLookup: async ({ db, auth, query }) =>
    json(await patients.lookupPatients(db, auth, query)),
  patientDetail: async ({ db, auth, params }) =>
    json(await patients.patientDetail(db, auth, toId(params.id))),
  patientHistory: async ({ db, auth, params }) =>
    json(await patients.patientHistory(db, auth, toId(params.id))),
  patientOpdCard: async ({ db, auth, params }) =>
    json(await patients.opdCard(db, auth, toId(params.id))),
  patientReport: async ({ db, auth, query }) => {
    const { rows, encrypted } = await patients.patientReportSource(db, auth, query);
    if (query.format === 'csv') {
      const all = await patients.withNationalIds(rows, encrypted);
      return listResult(all, query, { entity: 'patient-report', columns: PATIENT_REPORT_COLUMNS });
    }
    const page = paginate(rows, query);
    return json(await patients.withNationalIds(page.data, encrypted), page.meta);
  },
};
