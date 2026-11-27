/** Admin area routes (AD-01…AD-24). Chart.js is registered here so it stays out of the login bundle. */
import type { Routes } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import type { StaffRoleSlug } from '@contracts';
import { MASTER_DESCRIPTORS, MASTER_ROUTE_ENTITIES } from './master/master-descriptors';
import { STAFF_CONFIG } from './staff/staff-config';

const staffRoutes = (role: StaffRoleSlug): Routes => {
  const title = STAFF_CONFIG[role].title;
  return [
    {
      path: role,
      data: { role },
      title: `${title} List · Jubicare`,
      loadComponent: () => import('./staff/staff-list.page').then((m) => m.StaffListPage),
    },
    {
      path: `${role}/new`,
      data: { role },
      title: `Add ${title} · Jubicare`,
      loadComponent: () => import('./staff/staff-form.page').then((m) => m.StaffFormPage),
    },
    {
      path: `${role}/:id/edit`,
      data: { role },
      title: `Edit ${title} · Jubicare`,
      loadComponent: () => import('./staff/staff-form.page').then((m) => m.StaffFormPage),
    },
    {
      path: `${role}/:id`,
      data: { role },
      title: `${title} · Jubicare`,
      loadComponent: () => import('./staff/staff-summary.page').then((m) => m.StaffSummaryPage),
    },
  ];
};

const masterPage = () => import('./master/master-crud.page').then((m) => m.MasterCrudPage);

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    providers: [provideCharts(withDefaultRegisterables())],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        title: 'Dashboard · Jubicare',
        loadComponent: () => import('./dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'patients',
        title: 'Patient List · Jubicare',
        loadComponent: () => import('./patients/patient-list.page').then((m) => m.PatientListPage),
      },
      {
        path: 'patients/:id',
        title: 'Patient Profile · Jubicare',
        loadComponent: () =>
          import('./patients/patient-profile.page').then((m) => m.PatientProfilePage),
      },
      {
        path: 'patients/:id/opd-card',
        title: 'OPD Card · Jubicare',
        loadComponent: () => import('./patients/opd-card.page').then((m) => m.OpdCardPage),
      },
      ...staffRoutes('doctors'),
      ...staffRoutes('counsellors'),
      ...staffRoutes('pharmacists'),
      {
        path: 'medicines',
        data: { entity: 'medicines' },
        title: 'Medicine List · Jubicare',
        loadComponent: masterPage,
      },
      {
        path: 'camp-activities',
        title: 'Camp Activities · Jubicare',
        loadComponent: () =>
          import('./activities/camp-activities.page').then((m) => m.CampActivitiesPage),
      },
      {
        path: 'pregnant-women',
        title: 'Pregnant Women · Jubicare',
        loadComponent: () =>
          import('./pregnant/pregnant-women.page').then((m) => m.PregnantWomenPage),
      },
      {
        path: 'medicine-log',
        title: 'Medicine Log · Jubicare',
        loadComponent: () =>
          import('./medicine-log/medicine-log.page').then((m) => m.MedicineLogPage),
      },
      ...MASTER_ROUTE_ENTITIES.map((entity) => ({
        path: `master/${entity}`,
        data: { entity },
        title: `${MASTER_DESCRIPTORS[entity]?.title} List · Jubicare`,
        loadComponent: masterPage,
      })),
      {
        path: 'reports',
        title: 'Reports · Jubicare',
        loadComponent: () => import('./reports/reports-hub.page').then((m) => m.ReportsHubPage),
      },
      {
        path: 'reports/patients',
        title: 'Patient Report · Jubicare',
        loadComponent: () =>
          import('./patients/patient-report.page').then((m) => m.PatientReportPage),
      },
      {
        path: 'reports/:slug',
        title: 'Report · Jubicare',
        loadComponent: () =>
          import('./reports/analytics-report.page').then((m) => m.AnalyticsReportPage),
      },
    ],
  },
];
