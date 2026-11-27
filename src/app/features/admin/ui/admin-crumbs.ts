/** Breadcrumb helper for admin pages. */
import { PATHS } from '@core/config/app-paths';
import type { Crumb } from '@shared/ui/page-header.component';

export function crumbs(...rest: Crumb[]): Crumb[] {
  return [{ label: 'Dashboard', link: PATHS.admin.dashboard }, ...rest];
}
