/** Where each role lands after login (SH-01). */
import type { Role } from '@contracts';

export const ROLE_HOME: Readonly<Record<Role, string>> = {
  ADMIN: '/admin/dashboard',
  COUNSELLOR: '/home',
  DOCTOR: '/home',
  PHARMACIST: '/home',
};
