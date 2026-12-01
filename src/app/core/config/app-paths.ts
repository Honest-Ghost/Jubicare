/**
 * App URLs in one place (navigation, tiles and redirects reference these, never string literals).
 * Screen IDs from docs/01_PRODUCT_SPEC.md in comments.
 */
export const PATHS = {
  login: '/login',
  forbidden: '/403',
  home: '/home', // CO-01 / DR-01 / PH-01
  profile: '/profile', // SH-03
  attendance: '/attendance', // My Attendance check-in (old-app parity, all field roles)
  masterSync: '/master-sync', // SH-04
  admin: {
    dashboard: '/admin/dashboard', // AD-01
    patients: '/admin/patients', // AD-02 (+ /:id AD-03, /:id/opd-card AD-04)
    doctors: '/admin/doctors', // AD-05 (+ new|:id/edit AD-06, :id AD-07)
    counsellors: '/admin/counsellors', // AD-08 (+ AD-09, AD-10)
    pharmacists: '/admin/pharmacists', // AD-11 (+ AD-12, AD-13)
    medicines: '/admin/medicines', // AD-14
    campActivities: '/admin/camp-activities', // AD-15
    pregnantWomen: '/admin/pregnant-women', // AD-16
    medicineLog: '/admin/medicine-log', // AD-17
    master: '/admin/master', // AD-18…AD-23: /admin/master/:entity
    reports: '/admin/reports', // report centre (redesign)
    patientReport: '/admin/reports/patients', // AD-24
  },
  counsellor: {
    families: '/counsellor/families', // CO-02
    familyNew: '/counsellor/families/new', // CO-03
    patients: '/counsellor/patients', // CO-04
    appointmentNew: '/counsellor/appointments/new', // CO-05
    appointmentStatus: '/counsellor/appointments', // CO-06
    appointmentList: '/counsellor/appointments/list', // CO-06 Assigned / Not Assigned lists
    attendance: '/counsellor/attendance', // CO-07
    activityNew: '/counsellor/activities/new', // CO-08
    camps: '/counsellor/camps', // CO-09
    devices: '/counsellor/devices', // CO-10
    devicesMonthly: '/counsellor/devices/monthly', // CO-11
    smartClinic: '/counsellor/smart-clinic', // CO-12
    checkup: '/counsellor/checkup', // CO-13
    doctorCaseStatus: '/counsellor/case-status/doctor', // CO-14
    pharmacistCaseStatus: '/counsellor/case-status/pharmacist', // CO-15
    caseList: '/counsellor/cases', // CO-14/15 filtered lists
    nutrition: '/counsellor/nutrition-growth', // CO-16
  },
  doctor: {
    pending: '/doctor/pending', // DR-02
    patients: '/doctor/patients', // DR-03
    caseDetail: '/doctor/cases', // DR-04 /:id (DR-05 recap modal for attended)
  },
  pharmacist: {
    pending: '/pharmacist/pending-delivery', // PH-02
    dispense: '/pharmacist/dispense', // PH-03 /:caseId
    stock: '/pharmacist/stock', // PH-04
    requests: '/pharmacist/requests', // PH-05
    deliveryStatus: '/pharmacist/delivery-status', // PH-06
    deliveries: '/pharmacist/deliveries', // PH-06 filtered list
  },
} as const;
