/**
 * Sponsor / partner logos. Signed-in screens use the partner config returned by `/auth/me`;
 * the login screen (no session yet) falls back to the bundled assets in BRAND_ASSETS.
 * `chip` wraps the logo in a white plate for coloured backgrounds (logos are transparent PNGs
 * whose dark-blue/green parts disappear on brand blue).
 */
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AuthStore } from '@core/auth/auth.store';
import { BRAND_ASSETS } from '@core/config/brand-assets';

@Component({
  selector: 'app-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0' },
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 6px 10px;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 1px 2px rgb(15 27 45 / 0.08);
    }
    img {
      display: block;
      width: auto;
      max-width: 100%;
      object-fit: contain;
    }
  `,
  template: `
    @if (kind() === 'jubicare') {
      <span class="text-xl font-bold tracking-tight" aria-label="Jubicare"
        ><span class="text-brand-700">JUBI</span><span class="text-accent-400">CARE</span></span
      >
    } @else {
      <span [class.chip]="chip()">
        <img [src]="src()" [alt]="name()" [style.height.px]="height()" decoding="async" />
      </span>
    }
  `,
})
export class BrandLogoComponent {
  private readonly auth = inject(AuthStore);
  readonly kind = input<'sponsor' | 'partner' | 'jubicare'>('partner');
  readonly height = input(36);
  readonly chip = input(false);

  protected readonly src = computed(() =>
    this.kind() === 'sponsor'
      ? (this.auth.sponsors()[0]?.logoUrl ?? BRAND_ASSETS.sponsor.logo)
      : (this.auth.partner()?.logoUrl ?? BRAND_ASSETS.partner.logo),
  );
  protected readonly name = computed(() =>
    this.kind() === 'sponsor'
      ? (this.auth.sponsors()[0]?.name ?? BRAND_ASSETS.sponsor.name)
      : (this.auth.partner()?.name ?? BRAND_ASSETS.partner.name),
  );
}
