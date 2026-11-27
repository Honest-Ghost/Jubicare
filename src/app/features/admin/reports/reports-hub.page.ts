/** Report centre: every admin report as a card (analytics + operational). */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideDynamicIcon } from '@lucide/angular';
import { PATHS } from '@core/config/app-paths';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { ANALYTICS_REPORTS, OPERATIONAL_REPORTS, reportLink } from './report-catalog';

@Component({
  selector: 'app-reports-hub-page',
  imports: [RouterLink, LucideDynamicIcon, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .grid-cards {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    }
    .report {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 20px;
      text-decoration: none;
      transition:
        border-color var(--motion-fast) var(--ease),
        box-shadow var(--motion-fast) var(--ease);
      &:hover {
        border-color: var(--border-strong);
        box-shadow: 0 6px 20px rgb(15 27 45 / 0.08);
      }
      &:hover .go {
        color: var(--brand-600);
        transform: translateX(2px);
      }
      &:focus-visible {
        outline: 2px solid var(--brand-600);
        outline-offset: 2px;
      }
    }
    .ico {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: var(--brand-50);
      color: var(--brand-600);
    }
    .go {
      color: var(--text-400);
      transition:
        color var(--motion-fast) var(--ease),
        transform var(--motion-fast) var(--ease);
    }
  `,
  template: `
    <app-page-header title="Reports" [crumbs]="crumbs" />
    <p class="-mt-3 mb-6 max-w-2xl text-sm text-ink-400">
      Filter by state, district, block and period. Every report can be exported to CSV or printed.
    </p>

    <h2 class="mb-3 text-[15px] font-semibold text-ink-900">Analytics</h2>
    <div class="grid-cards mb-8">
      @for (r of analytics; track r.slug) {
        <a class="card report" [routerLink]="link(r)">
          <div class="flex items-center justify-between">
            <span class="ico"><svg [lucideIcon]="r.icon" [size]="20"></svg></span>
            <svg class="go" [lucideIcon]="arrow" [size]="18"></svg>
          </div>
          <div>
            <h3 class="text-[15px] font-semibold text-ink-900">{{ r.title }}</h3>
            <p class="mt-1 text-[13px] leading-5 text-ink-400">{{ r.description }}</p>
          </div>
        </a>
      }
    </div>

    <h2 class="mb-3 text-[15px] font-semibold text-ink-900">Operational</h2>
    <div class="grid-cards">
      @for (r of operational; track r.link) {
        <a class="card report" [routerLink]="r.link">
          <div class="flex items-center justify-between">
            <span class="ico"><svg [lucideIcon]="r.icon" [size]="20"></svg></span>
            <svg class="go" [lucideIcon]="arrow" [size]="18"></svg>
          </div>
          <div>
            <h3 class="text-[15px] font-semibold text-ink-900">{{ r.title }}</h3>
            <p class="mt-1 text-[13px] leading-5 text-ink-400">{{ r.description }}</p>
          </div>
        </a>
      }
    </div>
  `,
})
export class ReportsHubPage {
  protected readonly crumbs = [
    { label: 'Dashboard', link: PATHS.admin.dashboard },
    { label: 'Reports' },
  ];
  protected readonly analytics = ANALYTICS_REPORTS;
  protected readonly operational = OPERATIONAL_REPORTS;
  protected readonly arrow = LucideArrowRight;
  protected readonly link = reportLink;
}
