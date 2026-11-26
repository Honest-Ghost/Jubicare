/** Field-role drawer items (SH-02). */
import {
  LucideActivity,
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
