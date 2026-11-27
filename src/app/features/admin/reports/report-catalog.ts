/**
 * Admin report catalogue (redesign). Analytics reports are driven by the existing
 * `GET /dashboard/charts/:key` endpoint with location + date filters — no new backend work.
 * Operational reports link to their existing list pages.
 */
import {
  LucideBaby,
  LucideCalendarDays,
  LucideFileChartColumn,
  LucideMapPinned,
  LucidePhoneCall,
  LucideStethoscope,
  LucideTent,
  LucideTruck,
  LucideUsers,
  LucideVirus,
  type LucideIcon,
} from '@lucide/angular';
import type { ChartKey } from '@contracts';
import { PATHS } from '@core/config/app-paths';
import type { AdminChartKind } from '../ui/admin-chart.component';

export interface AnalyticsReport {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly chartKey: ChartKey;
  readonly kind: AdminChartKind;
  readonly icon: LucideIcon;
  /** Header for the first table column. */
  readonly dimension: string;
  /** Ordinal dimensions (age bands, dates) keep source order; others rank by total. */
  readonly ranked: boolean;
}

export interface OperationalReport {
  readonly title: string;
  readonly description: string;
  readonly icon: LucideIcon;
  readonly link: string;
}

export const REPORTS_BASE = '/admin/reports';

export const ANALYTICS_REPORTS: readonly AnalyticsReport[] = [
  {
    slug: 'disease-surveillance',
    title: 'Disease surveillance',
    description: 'Diagnosed conditions ranked by cases for the selected area and period.',
    chartKey: 'disease',
    kind: 'horizontal',
    icon: LucideVirus,
    dimension: 'Disease',
    ranked: true,
  },
  {
    slug: 'location-coverage',
    title: 'Location coverage',
    description: 'Patients reached per location — spot under-served villages.',
    chartKey: 'location',
    kind: 'horizontal',
    icon: LucideMapPinned,
    dimension: 'Location',
    ranked: true,
  },
  {
    slug: 'doctor-workload',
    title: 'Doctor workload',
    description: 'Patients seen per doctor, to balance caseloads across MMUs.',
    chartKey: 'doctor',
    kind: 'horizontal',
    icon: LucideStethoscope,
    dimension: 'Doctor',
    ranked: true,
  },
  {
    slug: 'age-gender',
    title: 'Age & gender profile',
    description: 'Patient mix by age band and gender.',
    chartKey: 'age',
    kind: 'stacked',
    icon: LucideUsers,
    dimension: 'Age group',
    ranked: false,
  },
  {
    slug: 'daily-footfall',
    title: 'Daily footfall',
    description: 'Patients per day over the last seven days, by gender.',
    chartKey: 'last-7-days',
    kind: 'grouped',
    icon: LucideCalendarDays,
    dimension: 'Date',
    ranked: false,
  },
  {
    slug: 'maternal-trimester',
    title: 'Maternal care — trimesters',
    description: 'Registered pregnant women by trimester.',
    chartKey: 'pregnant-trimester',
    kind: 'pie',
    icon: LucideBaby,
    dimension: 'Trimester',
    ranked: false,
  },
  {
    slug: 'maternal-follow-up',
    title: 'Maternal follow-up calls',
    description: 'Follow-up call outcomes for pregnant women.',
    chartKey: 'pregnant-call-status',
    kind: 'pie',
    icon: LucidePhoneCall,
    dimension: 'Call status',
    ranked: true,
  },
];

export const OPERATIONAL_REPORTS: readonly OperationalReport[] = [
  {
    title: 'Patient report',
    description: 'Patient-level line list with filters and CSV export.',
    icon: LucideFileChartColumn,
    link: PATHS.admin.patientReport,
  },
  {
    title: 'Medicine requests',
    description: 'Dispatch and delivery status of pharmacist requests.',
    icon: LucideTruck,
    link: PATHS.admin.medicineLog,
  },
  {
    title: 'Camp activities',
    description: 'Awareness and health camps submitted by counsellors.',
    icon: LucideTent,
    link: PATHS.admin.campActivities,
  },
];

export const reportLink = (r: AnalyticsReport): string => `${REPORTS_BASE}/${r.slug}`;
export const findReport = (slug: string): AnalyticsReport | undefined =>
  ANALYTICS_REPORTS.find((r) => r.slug === slug);
