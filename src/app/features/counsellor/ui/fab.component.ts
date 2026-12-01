/** Floating "+" action button above the bottom safe area (CO-02, CO-09). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideDynamicIcon, LucidePlus } from '@lucide/angular';

@Component({
  selector: 'app-fab',
  imports: [RouterLink, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<a
    [routerLink]="link()"
    class="fab"
    [class.green]="tone() === 'green'"
    [attr.aria-label]="label()"
    ><svg [lucideIcon]="icon" [size]="28"></svg
  ></a>`,
  styles: `
    .fab {
      position: fixed;
      right: max(16px, calc(50vw - 384px + 16px));
      bottom: calc(24px + var(--tabbar-h, env(safe-area-inset-bottom)));
      z-index: 30;
      display: grid;
      place-items: center;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: var(--brand-600);
      color: #fff;
      box-shadow: 0 6px 18px rgba(0, 32, 74, 0.3);
    }
    .fab.green {
      background: var(--success);
    }
  `,
})
export class FabComponent {
  protected readonly icon = LucidePlus;
  readonly link = input.required<string>();
  readonly label = input.required<string>();
  readonly tone = input<'brand' | 'green'>('brand');
}
