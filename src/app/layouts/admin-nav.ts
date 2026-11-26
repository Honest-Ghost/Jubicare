/** Admin top navigation (SH-02). */
import {
  LucideBoxes,
  LucideChartPie,
  LucideClipboardList,
  LucideDatabase,
  LucideFileChartColumn,
  type LucideIcon,
} from '@lucide/angular';
import { PATHS } from '@core/config/app-paths';

export interface NavLink {
  readonly label: string;
  readonly link: string;
}
export interface NavGroup {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly link?: string;
  readonly children?: readonly NavLink[];
}

const A = PATHS.admin;
export const ADMIN_NAV: readonly NavGroup[] = [
  { label: 'Dashboard', icon: LucideChartPie, link: A.dashboard },
  {
    label: 'Line Listing',
    icon: LucideClipboardList,
    children: [
      { label: 'Doctor', link: A.doctors },
      { label: 'Counsellor', link: A.counsellors },
      { label: 'Pharmacist', link: A.pharmacists },
      { label: 'Patient', link: A.patients },
      { label: 'Medicine', link: A.medicines },
      { label: 'Camp Activities', link: A.campActivities },
      { label: 'Pregnant Women', link: A.pregnantWomen },
    ],
  },
  {
    label: 'Medicine Inventory',
    icon: LucideBoxes,
    children: [{ label: 'Medicine Inventory', link: A.medicineLog }],
  },
  {
    label: 'Master',
    icon: LucideDatabase,
    children: ['states', 'districts', 'blocks', 'villages', 'diseases', 'symptoms'].map((e) => ({
      label: e.charAt(0).toUpperCase() + e.slice(1, -1).replace(/ie$/, 'y'),
      link: `${A.master}/${e}`,
    })),
  },
  {
    label: 'Report',
    icon: LucideFileChartColumn,
    children: [{ label: 'Patient Report', link: A.patientReport }],
  },
];
