/** AD-04 OPD Card: A4 print layout; shell/nav/buttons hidden by `@media print` (.no-print). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideDynamicIcon, LucidePrinter } from '@lucide/angular';
import { PatientsApi } from '@core/api/people.api';
import { formatDate } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { SecureImageComponent } from '@shared/ui/secure-image.component';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { BrandLogoComponent } from '@layouts/brand-logos.component';

@Component({
  selector: 'app-opd-card-page',
  imports: [
    MatButtonModule,
    RouterLink,
    LucideDynamicIcon,
    SecureImageComponent,
    ErrorStateComponent,
    SkeletonComponent,
    BrandLogoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './opd-card.page.html',
  styleUrl: './opd-card.page.scss',
})
export class OpdCardPage {
  private readonly api = inject(PatientsApi);
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly printIcon = LucidePrinter;
  protected readonly fmt = formatDate;
  protected readonly nameOf = (x: { name: string }): string => x.name;
  protected readonly card = injectLoadable(() => this.api.opdCard(this.id));
  protected readonly tests = computed(() => {
    const v = this.card.data()?.patient.latestCase?.vitals;
    const show = (n: number | null | undefined, unit: string) =>
      n == null ? 'NA' : `${n} ${unit}`;
    const bp = v?.bpHigh != null && v.bpLow != null ? `${v.bpHigh}/${v.bpLow} mmHg` : 'NA';
    return [
      { name: 'BP', value: bp },
      { name: 'Sugar', value: show(v?.sugarMgdl, 'mg/dl') },
      { name: 'Temperature', value: show(v?.temperatureF, '°F') },
      { name: 'Blood Oxygen Level', value: show(v?.spo2, '%') },
      { name: 'Pulse', value: show(v?.pulseBpm, 'BPM') },
    ];
  });

  protected print(): void {
    window.print();
  }
}
