/** Toasts (05 §3): 4 s; errors persist until dismissed; bottom on phones, top-right on desktop. */
import { BreakpointObserver } from '@angular/cdk/layout';
import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MQ } from './breakpoints';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snack = inject(MatSnackBar);
  private readonly bp = inject(BreakpointObserver);

  success(message: string): void {
    this.open(message, 'toast-success', 4000);
  }
  info(message: string): void {
    this.open(message, '', 4000);
  }
  /** Use ApiError.message (already friendly) — never raw server text. */
  error(message: string): void {
    this.open(message, 'toast-error', 0);
  }

  private open(message: string, panelClass: string, duration: number): void {
    const isPhone = this.bp.isMatched(MQ.PHONE);
    this.snack.open(message, 'Dismiss', {
      duration: duration || undefined,
      panelClass: panelClass || undefined,
      horizontalPosition: isPhone ? 'center' : 'right',
      verticalPosition: isPhone ? 'bottom' : 'top',
      politeness: panelClass === 'toast-error' ? 'assertive' : 'polite',
    });
  }
}
