/** Sponsor / partner logos from config (no real artwork — placeholders from partner rows, 00 §1.5). */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AuthStore } from '@core/auth/auth.store';

@Component({
  selector: 'app-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (kind() === 'jubicare') {
      <span class="text-xl font-bold tracking-tight" aria-label="Jubicare"
        ><span class="text-brand-700">JUBI</span><span class="text-accent-400">CARE</span></span
      >
    } @else if (logoUrl(); as url) {
      <img
        [src]="url"
        [alt]="name()"
        [height]="height()"
        [style.height.px]="height()"
        class="w-auto"
      />
    } @else {
      <span class="font-semibold text-brand-700">{{ name() }}</span>
    }
  `,
})
export class BrandLogoComponent {
  private readonly auth = inject(AuthStore);
  readonly kind = input<'sponsor' | 'partner' | 'jubicare'>('partner');
  readonly height = input(36);

  protected logoUrl(): string | null {
    return this.kind() === 'sponsor'
      ? (this.auth.sponsors()[0]?.logoUrl ?? null)
      : (this.auth.partner()?.logoUrl ?? null);
  }
  protected name(): string {
    return this.kind() === 'sponsor'
      ? (this.auth.sponsors()[0]?.name ?? 'Sponsor')
      : (this.auth.partner()?.name ?? 'Partner');
  }
}
