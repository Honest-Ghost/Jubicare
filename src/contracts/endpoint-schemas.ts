/**
 * Request/response schemas per endpoint, keyed exactly like `API_ROUTES`.
 * Used by the mock router (validation) and `scripts/generate-openapi.ts`. Not imported by
 * the Angular app, which keeps zod out of the UI bundle.
 */
import { z } from 'zod';
import type { ApiRouteId } from './routes';
import * as S from './schemas';

export interface EndpointSchemas {
  readonly params?: z.ZodObject;
  readonly query?: z.ZodObject;
  readonly body?: z.ZodType;
  /** Schema of the full success envelope. */
  readonly response?: z.ZodType;
  /** Endpoint also answers `format=csv` with a file. */
  readonly csv?: boolean;
  readonly multipart?: boolean;
}

const data = S.dataEnvelope;
const page = S.pageEnvelope;
const nullable = <T extends z.ZodType>(s: T) => data(s.nullable());
const empty = data(z.null());

export const ENDPOINT_SCHEMAS = {
  authCaptcha: { response: data(S.CaptchaResponseSchema) },
  authLogin: { body: S.LoginRequestSchema, response: data(S.LoginResponseSchema) },
  authRefresh: { response: data(S.TokenResponseSchema) },
  authLogout: { response: empty },
  authMe: { response: data(S.MeResponseSchema) },
  authAcceptTerms: { response: data(S.TermsAcceptResultSchema) },

  masterOptions: {
    params: S.MasterEntityParamsSchema,
    query: S.MasterOptionsQuerySchema,
    response: data(z.array(S.OptionSchema)),
  },
  masterBundle: { response: data(S.MasterBundleSchema) },
  masterList: {
    params: S.MasterEntityParamsSchema,
    query: S.MasterListQuerySchema,
    response: page(S.MasterRowSchema),
    csv: true,
  },
  masterCreate: {
    params: S.MasterEntityParamsSchema,
    body: S.MasterCreateSchema,
    response: data(S.MasterRowSchema),
  },
  masterUpdate: {
    params: S.MasterEntityIdParamsSchema,
    body: S.MasterUpdateSchema,
    response: data(S.MasterRowSchema),
  },

  doctorOptions: { response: data(z.array(S.DoctorOptionSchema)) },
  staffList: {
    params: S.StaffRoleParamsSchema,
    query: S.StaffListQuerySchema,
    response: page(S.StaffRowSchema),
    csv: true,
  },
  staffCreate: {
    params: S.StaffRoleParamsSchema,
    body: S.StaffCreateSchema,
    response: data(S.StaffDetailSchema),
  },
  staffDetail: { params: S.StaffRoleIdParamsSchema, response: data(S.StaffDetailSchema) },
  staffUpdate: {
    params: S.StaffRoleIdParamsSchema,
    body: S.StaffUpdateSchema,
    response: data(S.StaffDetailSchema),
  },
  staffResetPassword: {
    params: S.StaffRoleIdParamsSchema,
    body: S.ResetPasswordSchema,
    response: empty,
  },
  staffSummary: { params: S.StaffRoleIdParamsSchema, response: data(S.StaffSummarySchema) },
  staffPatients: {
    params: S.StaffRoleIdParamsSchema,
    query: S.StaffPatientsQuerySchema,
    response: page(S.StaffPatientRowSchema),
  },

  familyCreate: { body: S.FamilyCreateSchema, response: data(S.FamilyCreatedSchema) },
  familyList: { query: S.ListQuerySchema, response: page(S.FamilyRowSchema) },
  patientLookup: {
    query: S.PatientLookupQuerySchema,
    response: data(z.array(S.PatientCandidateSchema)),
  },
  patientList: { query: S.PatientListQuerySchema, response: page(S.PatientRowSchema), csv: true },
  patientDetail: { params: S.IdParamsSchema, response: data(S.PatientDetailSchema) },
  patientHistory: { params: S.IdParamsSchema, response: data(z.array(S.PatientHistoryItemSchema)) },
  patientOpdCard: { params: S.IdParamsSchema, response: data(S.OpdCardSchema) },
  patientReport: {
    query: S.PatientReportQuerySchema,
    response: page(S.PatientReportRowSchema),
    csv: true,
  },

  appointmentStatusSummary: { response: data(S.AppointmentStatusSummarySchema) },
  appointmentCreate: {
    body: S.AppointmentCreateSchema,
    response: data(S.AppointmentCreatedSchema),
  },
  appointmentList: { query: S.AppointmentListQuerySchema, response: page(S.AppointmentRowSchema) },
  appointmentAssign: {
    params: S.IdParamsSchema,
    body: S.AssignDoctorSchema,
    response: data(S.AppointmentRowSchema),
  },
  caseSummary: { response: data(S.CaseSummarySchema) },
  casePendingByDistrict: { response: data(S.PendingByDistrictSchema) },
  caseList: { query: S.CaseListQuerySchema, response: page(S.CaseRowSchema) },
  caseDetail: { params: S.IdParamsSchema, response: data(S.CaseDetailSchema) },
  caseSubmit: {
    params: S.IdParamsSchema,
    body: S.CaseSubmitSchema,
    response: data(S.CaseDetailSchema),
  },

  dispensingSummary: { response: data(S.DispensingSummarySchema) },
  dispensingList: { query: S.DispensingListQuerySchema, response: page(S.DispensingRowSchema) },
  dispensingDeliver: { params: S.CaseIdParamsSchema, response: data(S.DeliverResultSchema) },
  stockList: { query: S.StockListQuerySchema, response: page(S.StockRowSchema) },
  stockUpdate: {
    params: S.MedicineIdParamsSchema,
    body: S.StockUpdateSchema,
    response: data(S.StockRowSchema),
  },
  medicineRequestList: {
    query: S.MedicineRequestListQuerySchema,
    response: page(S.MedicineRequestRowSchema, S.MedicineRequestPageMetaSchema),
    csv: true,
  },
  medicineRequestCreate: {
    body: S.MedicineRequestCreateSchema,
    response: data(S.MedicineRequestDetailSchema),
  },
  medicineRequestDetail: {
    params: S.IdParamsSchema,
    response: data(S.MedicineRequestDetailSchema),
  },
  medicineRequestTransition: {
    params: S.IdParamsSchema,
    body: S.MedicineRequestTransitionSchema,
    response: data(S.MedicineRequestDetailSchema),
  },
  medicineRequestRevert: {
    params: S.IdParamsSchema,
    response: data(S.MedicineRequestDetailSchema),
  },

  attendanceToday: { response: nullable(S.AttendanceLogSchema) },
  attendanceUpsert: { body: S.AttendanceUpsertSchema, response: data(S.AttendanceLogSchema) },
  checkInList: {
    query: S.CheckInListQuerySchema,
    response: page(S.CheckInSchema, S.CheckInPageMetaSchema),
  },
  checkInCreate: { body: S.CheckInCreateSchema, response: data(S.CheckInSchema) },
  activityList: {
    query: S.ActivityListQuerySchema,
    response: page(S.ActivityRowSchema),
    csv: true,
  },
  activityCreate: { body: S.ActivityCreateSchema, response: data(S.ActivityRowSchema) },
  activityDetail: { params: S.IdParamsSchema, response: data(S.ActivityRowSchema) },
  activityUpdate: {
    params: S.IdParamsSchema,
    body: S.ActivityUpdateSchema,
    response: data(S.ActivityRowSchema),
  },
  deviceReportLatest: { response: nullable(S.DeviceReportSchema) },
  deviceReportUpsert: { body: S.DeviceReportUpsertSchema, response: data(S.DeviceReportSchema) },
  deviceReportMonthly: { query: S.DeviceMonthlyQuerySchema, response: data(S.DeviceMonthlySchema) },
  pregnantList: {
    query: S.PregnantListQuerySchema,
    response: page(S.PregnantRowSchema),
    csv: true,
  },

  dashboardSummary: { query: S.DashboardQuerySchema, response: data(S.DashboardSummarySchema) },
  dashboardChart: {
    params: S.ChartKeyParamsSchema,
    query: S.DashboardQuerySchema,
    response: data(S.ChartResponseSchema),
  },
  homeSummary: { response: data(S.HomeSummarySchema) },

  uploadCreate: { body: S.UploadFormSchema, response: data(S.UploadResultSchema), multipart: true },
  fileGet: { params: S.FileIdParamsSchema },
} as const satisfies Record<ApiRouteId, EndpointSchemas>;
