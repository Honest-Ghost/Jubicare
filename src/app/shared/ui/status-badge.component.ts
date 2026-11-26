/** Text + colour badge for every status in the app (colour is never the only signal, 05 §4.1). */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ACTIVITY_STATUS_LABELS,
  ASSIGNMENT_LABELS,
  CASE_STATUS_LABELS,
  DELIVERY_STATUS_LABELS,
  DEVICE_STATUS_LABELS,
  FEE_TYPE_LABELS,
  MEDICINE_REQUEST_STATUS_LABELS,
  STAFF_STATUS_LABELS,
} from '@contracts';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';

const LABELS: Readonly<Record<string, string>> = {
  ...STAFF_STATUS_LABELS,
  ...CASE_STATUS_LABELS,
  ...MEDICINE_REQUEST_STATUS_LABELS,
  ...ACTIVITY_STATUS_LABELS,
  ...FEE_TYPE_LABELS,
  ...ASSIGNMENT_LABELS,
  ...DEVICE_STATUS_LABELS,
  ...DELIVERY_STATUS_LABELS,
  PENDING: 'Pending',
  DELIVERED: 'Delivered',
};
const TONES: Readonly<Record<string, BadgeTone>> = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
  PENDING: 'warning',
  ATTENDED: 'success',
  REQUESTED: 'warning',
  DISPATCHED: 'info',
  DELIVERED: 'success',
  DRAFT: 'neutral',
  SUBMITTED: 'success',
  PAID: 'brand',
  FREE: 'neutral',
  ASSIGNED: 'info',
  NOT_ASSIGNED: 'warning',
  WORKING: 'success',
  NOT_WORKING: 'danger',
  NA: 'neutral',
  PURCHASE_REQUESTED: 'warning',
  NOT_REQUIRED: 'neutral',
  NONE: 'neutral',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [attr.data-tone]="tone()">{{ text() }}</span>`,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      line-height: 20px;
    }
    .badge::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    [data-tone='success'] {
      background: #dcfce7;
      color: #166534;
    }
    [data-tone='warning'] {
      background: #fef3c7;
      color: #92400e;
    }
    [data-tone='danger'] {
      background: #fee2e2;
      color: #991b1b;
    }
    [data-tone='info'] {
      background: #e0f2fe;
      color: #075985;
    }
    [data-tone='brand'] {
      background: #eaf2fb;
      color: var(--brand-700);
    }
    [data-tone='neutral'] {
      background: #eef2f7;
      color: var(--text-600);
    }
  `,
})
export class StatusBadgeComponent {
  /** A status enum value (e.g. `PENDING`) or free text with an explicit tone. */
  readonly status = input.required<string>();
  readonly label = input<string>();
  readonly toneOverride = input<BadgeTone>(undefined, { alias: 'tone' });
  protected readonly text = computed(() => this.label() ?? LABELS[this.status()] ?? this.status());
  protected readonly tone = computed(
    () => this.toneOverride() ?? TONES[this.status()] ?? 'neutral',
  );
}
