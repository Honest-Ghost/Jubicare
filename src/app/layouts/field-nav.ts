/** Field-role drawer items (SH-02). */
import {
  LucideBriefcaseMedical,
  LucideCalendarCheck,
  LucideCalendarRange,
  LucideClipboardPlus,
  LucideDownload,
  LucideHouse,
  LucideLayoutGrid,
  LucideListChecks,
  LucideMapPin,
  LucidePackage,
  LucidePill,
  LucideStethoscope,
  LucideThermometer,
  LucideTruck,
  LucideUserRound,
  LucideUsers,
  type LucideIcon,
} from '@lucide/angular';
import type { StaffRole } from '@contracts';
import { PATHS } from '@core/config/app-paths';

export interface DrawerItem {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly link: string;
}

const COMMON_TOP: readonly DrawerItem[] = [
  { label: 'Home', icon: LucideHouse, link: PATHS.home },
  { label: 'My Attendance', icon: LucideCalendarCheck, link: PATHS.attendance },
];
const COMMON_BOTTOM: readonly DrawerItem[] = [
  { label: 'My Profile', icon: LucideUserRound, link: PATHS.profile },
  { label: 'Download Master Data', icon: LucideDownload, link: PATHS.masterSync },
];

/** Drawer (all sizes; the only menu on desktop, where the tab bar is hidden). */
export const FIELD_NAV: Readonly<Record<StaffRole, readonly DrawerItem[]>> = {
  COUNSELLOR: [
    ...COMMON_TOP,
    { label: 'Register Patient', icon: LucideClipboardPlus, link: PATHS.counsellor.appointmentNew },
    {
      label: 'Appointment Status',
      icon: LucideListChecks,
      link: PATHS.counsellor.appointmentStatus,
    },
    { label: 'Patient List', icon: LucideUsers, link: PATHS.counsellor.patients },
    { label: 'Check-up', icon: LucideStethoscope, link: PATHS.counsellor.checkup },
    { label: 'Camp Activities', icon: LucideMapPin, link: PATHS.counsellor.camps },
    { label: 'Health Devices', icon: LucideThermometer, link: PATHS.counsellor.devices },
    {
      label: 'Devices Monthly Report',
      icon: LucideCalendarRange,
      link: PATHS.counsellor.devicesMonthly,
    },
    ...COMMON_BOTTOM,
  ],
  DOCTOR: [
    ...COMMON_TOP,
    { label: 'Pending Cases', icon: LucideBriefcaseMedical, link: PATHS.doctor.pending },
    { label: 'Patients', icon: LucideUsers, link: PATHS.doctor.patients },
    ...COMMON_BOTTOM,
  ],
  PHARMACIST: [
    ...COMMON_TOP,
    { label: 'Pending Delivery', icon: LucideTruck, link: PATHS.pharmacist.pending },
    { label: 'Stock Management', icon: LucidePackage, link: PATHS.pharmacist.stock },
    { label: 'Delivery Status', icon: LucidePill, link: PATHS.pharmacist.deliveryStatus },
    ...COMMON_BOTTOM,
  ],
};

/**
 * Bottom tab bar (phones/tablets), matching the client's previous app:
 * counsellor Home · Status · Register · Camps · Devices · Attend; doctor Home · Case · Attend;
 * pharmacist Home · Stock · Attend. Profile is on the hero avatar and in the drawer.
 */
const HOME_TAB: DrawerItem = { label: 'Home', icon: LucideLayoutGrid, link: PATHS.home };
const ATTEND_TAB: DrawerItem = {
  label: 'Attend',
  icon: LucideCalendarCheck,
  link: PATHS.attendance,
};

export const FIELD_TABS: Readonly<Record<StaffRole, readonly DrawerItem[]>> = {
  COUNSELLOR: [
    HOME_TAB,
    { label: 'Status', icon: LucideListChecks, link: PATHS.counsellor.appointmentStatus },
    { label: 'Register', icon: LucideClipboardPlus, link: PATHS.counsellor.appointmentNew },
    { label: 'Camps', icon: LucideMapPin, link: PATHS.counsellor.camps },
    { label: 'Devices', icon: LucideThermometer, link: PATHS.counsellor.devices },
    ATTEND_TAB,
  ],
  DOCTOR: [
    HOME_TAB,
    { label: 'Case', icon: LucideBriefcaseMedical, link: PATHS.doctor.pending },
    ATTEND_TAB,
  ],
  PHARMACIST: [
    HOME_TAB,
    { label: 'Stock', icon: LucidePackage, link: PATHS.pharmacist.stock },
    ATTEND_TAB,
  ],
};
