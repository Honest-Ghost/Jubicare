/** Home hero (05 §3): gradient band with curved bottom, avatar, greeting, Online dot, My Profile pill. */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OnlineStatusDotComponent } from './display.components';

@Component({
  selector: 'app-home-hero',
  imports: [RouterLink, OnlineStatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <span class="avatar" aria-hidden="true">{{ initials() }}</span>
      <div class="min-w-0 flex-1">
        <p class="line-clamp-2 text-lg font-semibold leading-snug text-white">{{ greeting() }}</p>
        <span class="mt-1 inline-flex rounded-full bg-white/90 px-2 py-0.5"
          ><app-online-status-dot [online]="online()"
        /></span>
      </div>
      <a routerLink="/profile" class="pill">My Profile</a>
    </section>
  `,
  styles: `
    .hero {
      display: flex;
      align-items: center;
      gap: 14px;
      margin: -16px -16px 16px;
      padding: 22px 18px 34px;
      background: linear-gradient(135deg, var(--brand-600), var(--brand-900));
      border-radius: 0 0 24px 24px;
    }
    /* Wider than a phone the band would float mid-page; show it as a full card instead. */
    @media (min-width: 768px) {
      .hero {
        margin: 0 0 16px;
        padding: 20px;
        border-radius: var(--radius-card);
      }
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      flex-shrink: 0;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.18);
      border: 2px solid rgba(255, 255, 255, 0.5);
      color: #fff;
      font-size: 20px;
      font-weight: 600;
    }
    .pill {
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--accent-400);
      color: var(--brand-900);
      font-weight: 600;
      font-size: 13px;
      text-decoration: none;
      white-space: nowrap;
      min-height: 40px;
      display: inline-flex;
      align-items: center;
    }
  `,
})
export class HomeHeroComponent {
  readonly name = input.required<string>();
  readonly greeting = input.required<string>();
  readonly online = input(true);
  protected readonly initials = computed(() =>
    this.name()
      .replace(/^Dr\.\s*/, '')
      .split(/\s+/)
      .map((p) => p[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );
}
