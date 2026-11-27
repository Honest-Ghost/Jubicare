/** Counsellor area (CO-02…CO-16). Paths mirror PATHS.counsellor; titles feed the field app bar. */
import type { Routes } from '@angular/router';

export const COUNSELLOR_ROUTES: Routes = [
  {
    path: 'families',
    data: { title: 'Family List' },
    loadComponent: () =>
      import('./families/family-list.component').then((m) => m.FamilyListComponent),
  },
  {
    path: 'families/new',
    data: { title: 'Family Registration' },
    loadComponent: () =>
      import('./families/family-registration.component').then((m) => m.FamilyRegistrationComponent),
  },
  {
    path: 'patients',
    data: { title: 'Patient List' },
    loadComponent: () =>
      import('./patients/patient-list.component').then((m) => m.PatientListComponent),
  },
  {
    path: 'appointments/new',
    data: { title: 'Fill Appointment' },
    loadComponent: () =>
      import('./appointments/fill-appointment.component').then((m) => m.FillAppointmentComponent),
  },
  {
    path: 'appointments/list',
    data: { title: 'Appointments' },
    loadComponent: () =>
      import('./appointments/appointment-list.component').then((m) => m.AppointmentListComponent),
  },
  {
    path: 'appointments',
    data: { title: 'Appointment Status' },
    loadComponent: () =>
      import('./appointments/appointment-status.component').then(
        (m) => m.AppointmentStatusComponent,
      ),
  },
  {
    path: 'attendance',
    data: { title: 'Attendance' },
    loadComponent: () =>
      import('./attendance/attendance.component').then((m) => m.AttendanceComponent),
  },
  {
    path: 'activities/new',
    data: { title: 'Activities' },
    loadComponent: () =>
      import('./activities/activity-form.component').then((m) => m.ActivityFormComponent),
  },
  {
    path: 'activities/:id/edit',
    data: { title: 'Edit Activity' },
    loadComponent: () =>
      import('./activities/activity-form.component').then((m) => m.ActivityFormComponent),
  },
  {
    path: 'camps',
    data: { title: 'Camp List' },
    loadComponent: () =>
      import('./activities/camp-list.component').then((m) => m.CampListComponent),
  },
  {
    path: 'devices',
    data: { title: 'Health Devices' },
    loadComponent: () => import('./devices/devices.component').then((m) => m.DevicesComponent),
  },
  {
    path: 'devices/monthly',
    data: { title: 'Devices Monthly Report' },
    loadComponent: () =>
      import('./devices/devices-monthly.component').then((m) => m.DevicesMonthlyComponent),
  },
  {
    path: 'smart-clinic',
    data: { title: 'Smart Clinic' },
    loadComponent: () =>
      import('./smart-clinic/smart-clinic.component').then((m) => m.SmartClinicComponent),
  },
  {
    path: 'checkup',
    data: { title: 'Checkup' },
    loadComponent: () => import('./smart-clinic/checkup.component').then((m) => m.CheckupComponent),
  },
  {
    path: 'case-status/doctor',
    data: { title: 'Doctor Case Status', source: 'cases' },
    loadComponent: () =>
      import('./case-status/case-status.component').then((m) => m.CaseStatusComponent),
  },
  {
    path: 'case-status/pharmacist',
    data: { title: 'Pharmacist Case Status', source: 'dispensing' },
    loadComponent: () =>
      import('./case-status/case-status.component').then((m) => m.CaseStatusComponent),
  },
  {
    path: 'cases',
    data: { title: 'Cases' },
    loadComponent: () =>
      import('./case-status/case-list.component').then((m) => m.CaseListComponent),
  },
  {
    path: 'nutrition-growth',
    data: { title: 'Nutrition Growth' },
    loadComponent: () =>
      import('./nutrition/nutrition-growth.component').then((m) => m.NutritionGrowthComponent),
  },
];
