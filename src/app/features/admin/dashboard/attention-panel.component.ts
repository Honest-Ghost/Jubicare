/**
 * “Needs attention” + quick actions (dashboard redesign). Pulls live operational counts that
 * an admin should act on: medicine requests awaiting dispatch / in transit, inactive doctors.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronRight,
  LucideCircleCheck,
  LucideDynamicIcon,
  LucideFileChartColumn,
  LucidePackageCheck,
  LucideStethoscope,
  LucideTruck,
  LucideUserPlus,
  type LucideIcon,
} from '@lucide/angular';
import { forkJoin, map } from 'rxjs';
import { MedicineRequestsApi } from '@core/api/care.api';
import { StaffApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import { SkeletonComponent } from '@shared/ui/states.component';

interface AttentionItem {
  readonly label: string;
  readonly detail: string;
  readonly count: number;
  readonly icon: LucideIcon;
  readonly tone: 'amber' | 'brand' | 'rose';
  readonly link: string;
}

const A = PATHS.admin;

@Component({
  selector: 'app-attention-panel',
  imports: [RouterLink, LucideDynamicIcon, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      border-radius: 10px;
      text-decoration: none;
      transition: background-color var(--motion-fast) var(--ease);
      &:hover {
        background: var(--surface-50);
      }
      &:focus-visible {
        outline: 2px solid var(--brand-600);
        outline-offset: 1px;
      }
    }
    .dot {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      flex-shrink: 0;
      border-radius: 10px;
    }
    .amber {
      background: #fef4e2;
      color: #b45309;
    }
    .brand {
      background: #eaf2fb;
      color: #0b4f9e;
    }
    .rose {
      background: #fdecf1;
      color: #be185d;
    }
    .count {
      min-width: 28px;
      padding: 1px 8px;
      border-radius: 999px;
      background: var(--surface-50);
      font-size: 13px;
      font-weight: 700;
      text-align: center;
      color: var(--text-900);
    }
    .action {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 12px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-900);
      text-decoration: none;
      transition:
        border-color var(--motion-fast) var(--ease),
        box-shadow var(--motion-fast) var(--ease);
      &:hover {
        border-color: var(--border-strong);
        box-shadow: 0 2px 8px rgb(15 27 45 / 0.06);
      }
      &:focus-visible {
        outline: 2px solid var(--brand-600);
        outline-offset: 1px;
      }
      svg {
        color: var(--brand-600);
      }
    }
  `,
  template: `
    <section class="card flex h-full flex-col p-4" aria-labelledby="attention-title">
      <h2 id="attention-title" class="mb-1 px-1 text-[15px] font-semibold text-ink-900">
        Needs attention
      </h2>
      @if (data.status() === 'loading' && !data.data()) {
        <app-skeleton [rows]="3" [height]="44" />
      } @else if (items().length) {
        <ul class="grid gap-1">
          @for (it of items(); track it.label) {
            <li>
              <a class="row" [routerLink]="it.link">
                <span class="dot" [class]="it.tone"
                  ><svg [lucideIcon]="it.icon" [size]="17"></svg
                ></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-medium text-ink-900">{{ it.label }}</span>
                  <span class="block text-xs text-ink-400">{{ it.detail }}</span>
                </span>
                <span class="count">{{ it.count }}</span>
                <svg [lucideIcon]="icons.chevron" [size]="16" class="text-ink-400"></svg>
              </a>
            </li>
          }
        </ul>
      } @else {
        <p class="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-3 text-sm text-green-800">
          <svg [lucideIcon]="icons.ok" [size]="16"></svg>All clear — nothing waiting on you.
        </p>
      }

      <h2 class="mb-2 mt-5 px-1 text-[15px] font-semibold text-ink-900">Quick actions</h2>
      <div class="mt-auto grid grid-cols-3 gap-2">
        <a class="action" [routerLink]="links.newDoctor"
          ><svg [lucideIcon]="icons.add" [size]="18"></svg>Add doctor</a
        >
        <a class="action" [routerLink]="links.requests"
          ><svg [lucideIcon]="icons.dispatch" [size]="18"></svg>Dispatch</a
        >
        <a class="action" [routerLink]="links.report"
          ><svg [lucideIcon]="icons.report" [size]="18"></svg>Report</a
        >
      </div>
    </section>
  `,
})
export class AttentionPanelComponent {
  private readonly requests = inject(MedicineRequestsApi);
  private readonly staff = inject(StaffApi);
  protected readonly icons = {
    chevron: LucideChevronRight,
    ok: LucideCircleCheck,
    add: LucideUserPlus,
    dispatch: LucideTruck,
    report: LucideFileChartColumn,
  };
  protected readonly links = {
    newDoctor: `${A.doctors}/new`,
    requests: A.medicineLog,
    report: A.patientReport,
  };
  protected readonly data = injectLoadable(() =>
    forkJoin({
      counts: this.requests.list({ page: 1, pageSize: 1 }).pipe(map((p) => p.meta.counts)),
      inactiveDoctors: this.staff
        .list('doctors', { page: 1, pageSize: 1, status: 'INACTIVE' })
        .pipe(map((p) => p.meta.total)),
    }),
  );
  protected readonly items = computed((): AttentionItem[] => {
    const d = this.data.data();
    if (!d) return [];
    const all: AttentionItem[] = [
      {
        label: 'Awaiting dispatch',
        detail: 'Medicine requests raised by pharmacists',
        count: d.counts.requested,
        icon: LucidePackageCheck,
        tone: 'amber',
        link: A.medicineLog,
      },
      {
        label: 'In transit',
        detail: 'Dispatched, not yet delivered',
        count: d.counts.dispatched,
        icon: LucideTruck,
        tone: 'brand',
        link: A.medicineLog,
      },
      {
        label: 'Inactive doctors',
        detail: 'Review access or reassign caseload',
        count: d.inactiveDoctors,
        icon: LucideStethoscope,
        tone: 'rose',
        link: A.doctors,
      },
    ];
    return all.filter((i) => i.count > 0);
  });
}
