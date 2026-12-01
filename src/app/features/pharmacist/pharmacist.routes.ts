/** Pharmacist area routes (PH-02…PH-06, A-18). PH-01 home is wired in app.routes. */
import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';
import { PATHS } from '@core/config/app-paths';

const deliveries = () =>
  import('./deliveries/delivery-list.component').then((m) => m.DeliveryListComponent);

export const PHARMACIST_ROUTES: Routes = [
  {
    path: 'pending-delivery',
    data: { title: 'Pending Delivery', status: 'PENDING' },
    loadComponent: deliveries,
  },
  {
    path: 'deliveries',
    data: { title: 'Delivery List', status: 'PENDING' },
    loadComponent: deliveries,
  },
  {
    path: 'dispense/:caseId',
    data: { title: 'Dispense' },
    loadComponent: () => import('./dispense/dispense.component').then((m) => m.DispenseComponent),
  },
  {
    path: 'stock',
    data: { title: 'Stock Management' },
    loadComponent: () =>
      import('./stock/stock-management.component').then((m) => m.StockManagementComponent),
  },
  {
    path: 'requests',
    pathMatch: 'full',
    redirectTo: () =>
      inject(Router).createUrlTree([PATHS.pharmacist.stock], { queryParams: { tab: 'past' } }),
  },
  {
    path: 'delivery-status',
    data: { title: 'Delivery Status' },
    loadComponent: () =>
      import('./status/delivery-status.component').then((m) => m.DeliveryStatusComponent),
  },
];
