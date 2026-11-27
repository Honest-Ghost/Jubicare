/** Doctor area routes (DR-02…DR-05). DR-01 home is wired in app.routes. */
import type { Routes } from '@angular/router';

export const DOCTOR_ROUTES: Routes = [
  {
    path: 'pending',
    data: { title: 'Pending Cases' },
    loadComponent: () =>
      import('./pending/pending-cases.component').then((m) => m.PendingCasesComponent),
  },
  {
    path: 'patients',
    data: { title: 'Patient List' },
    loadComponent: () =>
      import('./patients/doctor-patients.component').then((m) => m.DoctorPatientsComponent),
  },
  {
    path: 'cases/:id',
    data: { title: 'Case Details' },
    loadComponent: () =>
      import('./case/case-details.component').then((m) => m.CaseDetailsComponent),
  },
];
