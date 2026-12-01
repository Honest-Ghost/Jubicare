/** Sticky bottom action bar on phones, inline on wider screens (05 §3 collapsible section form). */
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-form-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="bar"><ng-content /></div>`,
  styles: `
    .bar {
      position: sticky;
      bottom: var(--tabbar-h, 0px);
      z-index: 15;
      display: flex;
      gap: 8px;
      margin: 8px -16px -16px;
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
      background: rgba(244, 247, 251, 0.96);
      border-top: 1px solid var(--border);
      backdrop-filter: blur(4px);
    }
    :host ::ng-deep .bar > * {
      flex: 1;
      min-height: 48px;
    }
    @media (min-width: 640px) {
      .bar {
        position: static;
        margin: 8px 0 0;
        padding: 0;
        background: none;
        border: 0;
        justify-content: flex-end;
      }
      :host ::ng-deep .bar > * {
        flex: 0 0 auto;
        min-width: 160px;
      }
    }
  `,
})
export class FormActionsComponent {}
