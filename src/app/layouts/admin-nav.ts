/**
 * Admin navigation model (SH-02). One source of truth for the top bar, its dropdown panels,
 * the mobile drawer and the command palette.
 */
import {
  LucideBaby,
  LucideDatabase,
  LucideFileChartColumn,
  LucideHeartHandshake,
  LucideLayoutDashboard,
  LucideLayoutGrid,
  LucideMap,
  LucideMapPin,
  LucideMapPinned,
  LucidePill,
  LucidePillBottle,
  LucideStethoscope,
  LucideTent,
  LucideThermometer,
  LucideTruck,
  LucideUsers,
  LucideVirus,
  type LucideIcon,
} from '@lucide/angular';
import { PATHS } from '@core/config/app-paths';
import { ANALYTICS_REPORTS, reportLink } from '../features/admin/reports/report-catalog';

export interface NavLink {
  readonly label: string;
  readonly link: string;
  readonly icon: LucideIcon;
  readonly hint: string;
}
export interface NavGroup {
  readonly label: string;
  readonly link?: string;
  readonly icon: LucideIcon;
  readonly children?: readonly NavLink[];
}

const A = PATHS.admin;
const master = (slug: string, label: string, icon: LucideIcon, hint: string): NavLink => ({
  label,
  link: `${A.master}/${slug}`,
  icon,
  hint,
});

export const ADMIN_NAV: readonly NavGroup[] = [
  { label: 'Dashboard', icon: LucideLayoutDashboard, link: A.dashboard },
  {
    label: 'People',
    icon: LucideUsers,
    children: [
      {
        label: 'Patients',
        link: A.patients,
        icon: LucideUsers,
        hint: 'Registered patients and visits',
      },
      {
        label: 'Doctors',
        link: A.doctors,
        icon: LucideStethoscope,
        hint: 'MMU doctors and caseload',
      },
      {
        label: 'Counsellors',
        link: A.counsellors,
        icon: LucideHeartHandshake,
        hint: 'Field counsellors by area',
      },
      { label: 'Pharmacists', link: A.pharmacists, icon: LucidePill, hint: 'Dispensing staff' },
    ],
  },
  {
    label: 'Programs',
    icon: LucideTent,
    children: [
      {
        label: 'Camp Activities',
        link: A.campActivities,
        icon: LucideTent,
        hint: 'Awareness and health camps',
      },
      {
        label: 'Pregnant Women',
        link: A.pregnantWomen,
        icon: LucideBaby,
        hint: 'Maternal follow-up and calls',
      },
    ],
  },
  {
    label: 'Inventory',
    icon: LucidePillBottle,
    children: [
      { label: 'Medicines', link: A.medicines, icon: LucidePillBottle, hint: 'Medicine catalogue' },
      {
        label: 'Medicine Requests',
        link: A.medicineLog,
        icon: LucideTruck,
        hint: 'Dispatch and delivery tracking',
      },
    ],
  },
  {
    label: 'Reports',
    icon: LucideFileChartColumn,
    children: [
      { label: 'All reports', link: A.reports, icon: LucideLayoutGrid, hint: 'Report centre' },
      {
        label: 'Patient Report',
        link: A.patientReport,
        icon: LucideFileChartColumn,
        hint: 'Filter and export patient data',
      },
      ...ANALYTICS_REPORTS.map((r) => ({
        label: r.title,
        link: reportLink(r),
        icon: r.icon,
        hint: `Analytics by ${r.dimension.toLowerCase()}`,
      })),
    ],
  },
  {
    label: 'Master',
    icon: LucideDatabase,
    children: [
      master('states', 'States', LucideMap, 'State master'),
      master('districts', 'Districts', LucideMapPinned, 'District master'),
      master('blocks', 'Blocks', LucideMapPin, 'Block master'),
      master('villages', 'Villages', LucideMapPin, 'Village master'),
      master('diseases', 'Diseases', LucideVirus, 'Diagnosis list'),
      master('symptoms', 'Symptoms', LucideThermometer, 'Symptom list'),
    ],
  },
];

/** Quick-create actions for the “New” menu and the command palette. */
export const ADMIN_CREATE: readonly NavLink[] = [
  { label: 'Doctor', link: `${A.doctors}/new`, icon: LucideStethoscope, hint: 'Add a doctor' },
  {
    label: 'Counsellor',
    link: `${A.counsellors}/new`,
    icon: LucideHeartHandshake,
    hint: 'Add a counsellor',
  },
  { label: 'Pharmacist', link: `${A.pharmacists}/new`, icon: LucidePill, hint: 'Add a pharmacist' },
];

/** Flat list of every destination (command palette). */
export const ADMIN_DESTINATIONS: readonly NavLink[] = ADMIN_NAV.flatMap((g) =>
  g.link
    ? [{ label: g.label, link: g.link, icon: g.icon, hint: 'Overview' }]
    : (g.children ?? []).map((c) => ({ ...c, hint: `${g.label} · ${c.hint}` })),
);
