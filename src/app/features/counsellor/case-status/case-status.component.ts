/** CO-14 Doctor Case Status / CO-15 Pharmacist Case Status: two count cards → filtered lists. */
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { LucideCircleCheck, LucideHourglass } from '@lucide/angular';
import { CasesApi, DispensingApi } from '@core/api/care.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';
import { CASE_STATUS_SCREENS, type CaseSource } from './case-status.config';

@Component({
  selector: 'app-case-status',
  imports: [HomeTileComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    @let counts = summary.data();
    <div class="grid gap-3 sm:grid-cols-2">
      @for (card of screen().cards; track card.status; let i = $index) {
        <app-home-tile
          [label]="card.label"
          [icon]="i === 0 ? doneIcon : pendingIcon"
          [link]="listLink"
          [queryParams]="{ source: source(), status: card.status }"
          [value]="counts ? card.count(counts) : null"
          [tall]="true"
        />
      }
    </div>
  `,
})
export class CaseStatusComponent {
  private readonly cases = inject(CasesApi);
  private readonly dispensing = inject(DispensingApi);
  /** Route data: `cases` (CO-14) or `dispensing` (CO-15). */
  readonly source = input<CaseSource>('cases');
  protected readonly listLink = PATHS.counsellor.caseList;
  protected readonly doneIcon = LucideCircleCheck;
  protected readonly pendingIcon = LucideHourglass;
  protected readonly screen = computed(() => CASE_STATUS_SCREENS[this.source()]);
  protected readonly summary = injectLoadable(() => this.load());

  private load(): Observable<Record<string, number>> {
    const toRecord = (o: object) =>
      Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number')) as Record<
        string,
        number
      >;
    return this.source() === 'dispensing'
      ? this.dispensing.summary().pipe(map(toRecord))
      : this.cases.summary().pipe(map(toRecord));
  }
}
