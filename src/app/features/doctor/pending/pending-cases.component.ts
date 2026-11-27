/** DR-02 Pending Cases grouped by district: "51 — Pune Talegaon" → DR-03 filtered. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon, LucideMapPin } from '@lucide/angular';
import { CasesApi } from '@core/api/care.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '@shared/ui/states.component';

@Component({
  selector: 'app-pending-cases',
  imports: [
    RouterLink,
    LucideDynamicIcon,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (groups.status()) {
      @case ('error') {
        <app-error-state [message]="groups.error()?.message ?? ''" (retry)="groups.load()" />
      }
      @case ('success') {
        <ul class="grid gap-3 sm:grid-cols-2" aria-label="Pending cases by district">
          @for (g of groups.data(); track g.districtId) {
            <li>
              <a
                class="tile"
                [routerLink]="path"
                [queryParams]="{ status: 'PENDING', districtId: g.districtId }"
              >
                <span class="well"><svg [lucideIcon]="pin" [size]="26"></svg></span>
                <span class="flex-1"
                  ><span class="text-[28px] font-semibold text-brand-700">{{ g.count }}</span
                  ><span class="ml-2 text-base font-medium">— {{ g.districtName }}</span></span
                >
                <svg [lucideIcon]="chevron" [size]="20" class="text-ink-400"></svg>
              </a>
            </li>
          } @empty {
            <li>
              <app-empty-state
                title="No pending cases"
                hint="New cases appear here when a counsellor assigns them to you."
              />
            </li>
          }
        </ul>
      }
      @default {
        <div class="card p-4"><app-skeleton [rows]="3" [height]="56" /></div>
      }
    }
  `,
  styles: `
    .tile {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 88px;
      padding: 12px 14px;
      border-radius: var(--radius-card);
      background: var(--tile-bg);
      border: 1px solid #dbeefa;
      color: var(--text-900);
      text-decoration: none;
    }
    .tile:hover {
      box-shadow: var(--elevation-card);
    }
    .well {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #fff;
      color: var(--brand-600);
    }
  `,
})
export class PendingCasesComponent {
  private readonly api = inject(CasesApi);
  protected readonly path = PATHS.doctor.patients;
  protected readonly pin = LucideMapPin;
  protected readonly chevron = LucideChevronRight;
  protected readonly groups = injectLoadable(() => this.api.pendingByDistrict());
}
