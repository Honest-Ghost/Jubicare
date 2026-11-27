/** Field-role drawer items (SH-02). */
import {
  LucideActivity,
  LucideCalendarCheck,
  LucideClipboardPlus,
  LucideHourglass,
  LucidePackage,
  LucidePill,
  LucideTruck,
  LucideUserRound,
  LucideUsers,
  LucideCalendarRange,
  LucideDownload,
  LucideHouse,
  LucideStethoscope,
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
  { label: 'Download Master Data', icon: LucideDownload, link: PATHS.masterSync },
];

export const FIELD_NAV: Readonly<Record<StaffRole, readonly DrawerItem[]>> = {
  COUNSELLOR: [
    ...COMMON_TOP,
    { label: 'Activities', icon: LucideActivity, link: PATHS.counsellor.activityNew },
    { label: 'Health Devices', icon: LucideStethoscope, link: PATHS.counsellor.devices },
    {
      label: 'Devices Monthly Report',
      icon: LucideCalendarRange,
      link: PATHS.counsellor.devicesMonthly,
    },
  ],
  DOCTOR: COMMON_TOP,
  PHARMACIST: COMMON_TOP,
};

/** Bottom tab bar (phones/tablets): the role's top-level destinations. */
const PROFILE_TAB: DrawerItem = { label: 'Profile', icon: LucideUserRound, link: PATHS.profile };
const HOME_TAB: DrawerItem = { label: 'Home', icon: LucideHouse, link: PATHS.home };

export const FIELD_TABS: Readonly<Record<StaffRole, readonly DrawerItem[]>> = {
  COUNSELLOR: [
    HOME_TAB,
    { label: 'Patients', icon: LucideUsers, link: PATHS.counsellor.patients },
    { label: 'Check-up', icon: LucideClipboardPlus, link: PATHS.counsellor.checkup },
    { label: 'Appointments', icon: LucideCalendarCheck, link: PATHS.counsellor.appointmentStatus },
    PROFILE_TAB,
  ],
  DOCTOR: [
    HOME_TAB,
    { label: 'Pending', icon: LucideHourglass, link: PATHS.doctor.pending },
    { label: 'Patients', icon: LucideUsers, link: PATHS.doctor.patients },
    PROFILE_TAB,
  ],
  PHARMACIST: [
    HOME_TAB,
    { label: 'Deliveries', icon: LucideTruck, link: PATHS.pharmacist.pending },
    { label: 'Stock', icon: LucidePackage, link: PATHS.pharmacist.stock },
    { label: 'Requests', icon: LucidePill, link: PATHS.pharmacist.requests },
    PROFILE_TAB,
  ],
};
