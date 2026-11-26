/** Profile card (AD-07/AD-10/AD-13/SH-03): avatar, name, label/value lines, "Last Synced". */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { formatDateTime } from '@core/util/date';
import { SecureImageComponent } from './secure-image.component';

export interface ProfileLine {
  readonly label: string;
  readonly value: string | null | undefined;
}

@Component({
  selector: 'app-profile-card',
  imports: [SecureImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card p-5">
      <div class="flex items-center gap-4">
        @if (imageUrl()) {
          <app-secure-image
            [src]="imageUrl()"
            [alt]="name()"
            [width]="72"
            [height]="72"
            imgClass="h-[72px] w-[72px] rounded-full object-cover"
          />
        } @else {
          <span
            class="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full bg-brand-600 text-2xl font-semibold text-white"
            aria-hidden="true"
            >{{ initials() }}</span
          >
        }
        <div class="min-w-0">
          <h2 class="truncate text-lg font-semibold text-ink-900">{{ name() }}</h2>
          @if (subtitle()) {
            <p class="text-sm text-ink-600">{{ subtitle() }}</p>
          }
        </div>
      </div>
      <dl class="mt-4 grid gap-2 text-sm">
        @for (line of lines(); track line.label) {
          <div class="grid grid-cols-[120px_1fr] gap-2">
            <dt class="text-ink-600">{{ line.label }}</dt>
            <dd class="m-0 break-words text-ink-900">{{ line.value || 'NA' }}</dd>
          </div>
        }
        @if (lastSyncedAt() !== undefined) {
          <div class="grid grid-cols-[120px_1fr] gap-2">
            <dt class="text-ink-600">Last Synced</dt>
            <dd class="m-0">{{ synced() }}</dd>
          </div>
        }
      </dl>
      <ng-content />
    </section>
  `,
})
export class ProfileCardComponent {
  readonly name = input.required<string>();
  readonly subtitle = input<string>();
  readonly imageUrl = input<string | null>(null);
  readonly lines = input<readonly ProfileLine[]>([]);
  readonly lastSyncedAt = input<string | null | undefined>(undefined);
  protected readonly initials = computed(() =>
    this.name()
      .replace(/^Dr\.\s*/, '')
      .split(/\s+/)
      .map((p) => p[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );
  protected readonly synced = computed(() => formatDateTime(this.lastSyncedAt()));
}
