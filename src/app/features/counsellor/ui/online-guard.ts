/** Writes need connectivity (01 §10): returns false and tells the user when offline; form state is kept. */
import { inject } from '@angular/core';
import { OnlineStatusService } from '@core/util/online-status.service';
import { ToastService } from '@shared/ui/toast.service';

export function injectOnlineGuard(): () => boolean {
  const online = inject(OnlineStatusService).isOnline;
  const toast = inject(ToastService);
  return () => {
    if (online()) return true;
    toast.error("You're offline. Your entries are kept — submit again when you're back online.");
    return false;
  };
}
