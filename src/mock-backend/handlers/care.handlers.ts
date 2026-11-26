/** Appointments, cases, dispensing, stock and medicine-request handlers (04 §5–6). */
import { toId } from '../lib/text';
import * as appointments from '../services/appointment.service';
import * as cases from '../services/case.service';
import * as dispensing from '../services/dispensing.service';
import * as requests from '../services/medicine-request.service';
import { MEDICINE_REQUEST_COLUMNS } from './csv-columns';
import { listResult } from './list-result';
import { json, type HandlerMap } from './types';

export const careHandlers: HandlerMap = {
  appointmentCreate: async ({ db, auth, body }) =>
    json(await appointments.createAppointment(db, auth, body)),
  appointmentList: async ({ db, auth, query }) =>
    listResult(await appointments.listAppointments(db, auth, query), query),
  appointmentStatusSummary: async ({ db, auth }) =>
    json(await appointments.statusSummary(db, auth)),
  appointmentAssign: async ({ db, auth, params, body }) =>
    json(await appointments.assignDoctor(db, auth, toId(params.id), toId(body.doctorId))),
  caseSummary: async ({ db, auth }) => json(await cases.caseSummary(db, auth)),
  casePendingByDistrict: async ({ db, auth }) => json(await cases.pendingByDistrict(db, auth)),
  caseList: async ({ db, auth, query }) =>
    listResult(await cases.listCases(db, auth, query), query),
  caseDetail: async ({ db, auth, params }) =>
    json(await cases.caseDetail(db, auth, toId(params.id))),
  caseSubmit: async ({ db, auth, params, body }) =>
    json(await cases.submitCase(db, auth, toId(params.id), body)),
  dispensingSummary: async ({ db, auth }) => json(await dispensing.dispensingSummary(db, auth)),
  dispensingList: async ({ db, auth, query }) =>
    listResult(await dispensing.listDispensing(db, auth, query), query),
  dispensingDeliver: async ({ db, auth, params }) =>
    json(await dispensing.deliver(db, auth, toId(params.caseId))),
  stockList: async ({ db, auth, query }) =>
    listResult(await dispensing.listStock(db, auth, query), query),
  stockUpdate: async ({ db, auth, params, body }) =>
    json(await dispensing.setStock(db, auth, toId(params.medicineId), body.quantity)),
  medicineRequestList: async ({ db, auth, query }) => {
    const { rows, counts } = await requests.listRequests(db, auth, query);
    const csv =
      auth.user.role === 'ADMIN'
        ? { entity: 'medicine-requests', columns: MEDICINE_REQUEST_COLUMNS }
        : undefined;
    return listResult(rows, query, csv, { counts });
  },
  medicineRequestCreate: async ({ db, auth, body }) =>
    json(await requests.createRequest(db, auth, body)),
  medicineRequestDetail: async ({ db, auth, params }) =>
    json(await requests.requestDetail(db, auth, toId(params.id))),
  medicineRequestTransition: async ({ db, auth, params, body }) =>
    json(await requests.transitionRequest(db, auth, toId(params.id), body.to)),
  medicineRequestRevert: async ({ db, auth, params }) =>
    json(await requests.revertRequest(db, auth, toId(params.id))),
};
