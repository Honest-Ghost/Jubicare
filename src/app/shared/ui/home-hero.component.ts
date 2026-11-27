/**
 * Field home hero (redesign): time-of-day greeting with first name, role + date, online status,
 * avatar linking to the profile, and the village illustration as a subtle backdrop.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { format } from 'date-fns';
import { OnlineStatusDotComponent } from './display.components';

@Component({
  selector: 'app-home-hero',
  imports: [RouterLink, OnlineStatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero" aria-label="Welcome">
      <div class="relative z-10 flex items-start gap-3.5">
        <div class="min-w-0 flex-1">
          <p class="text-[13px] font-medium text-white/70">{{ today }}</p>
          <h2 class="mt-0.5 text-[22px] font-semibold leading-tight tracking-tight text-white">
            {{ greeting() }}
          </h2>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span class="chip">{{ role() }}</span>
            <span class="chip chip-light"><app-online-status-dot [online]="online()" /></span>
          </div>
        </div>
        <a routerLink="/profile" class="avatar" aria-label="My profile">{{ initials() }}</a>
      </div>
      <svg class="pulse" viewBox="0 0 300 60" aria-hidden="true">
        <path
          d="M0 34 H110 L122 12 L136 56 L150 22 L160 34 H300"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </section>
  `,
  styles: `
    .hero {
      position: relative;
      overflow: hidden;
      margin: -16px -16px 20px;
      padding: 20px 18px 28px;
      background:
        radial-gradient(90% 120% at 100% 0%, rgb(63 193 242 / 0.22), transparent 60%),
        linear-gradient(160deg, #0b3a75 0%, #072a55 100%);
      border-radius: 0 0 24px 24px;
    }
    @media (min-width: 768px) {
      .hero {
        margin: 0 0 20px;
        padding: 24px;
        border-radius: var(--radius-card);
      }
    }
    .pulse {
      position: absolute;
      right: -10px;
      bottom: 6px;
      width: 220px;
      color: #7cc4f0;
      opacity: 0.35;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgb(255 255 255 / 0.14);
      border: 1px solid rgb(255 255 255 / 0.18);
      color: #fff;
      font-size: 12px;
      font-weight: 600;
    }
    .chip-light {
      background: rgb(255 255 255 / 0.92);
      border-color: transparent;
      color: var(--text-900);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      flex-shrink: 0;
      border-radius: 50%;
      background: #fff;
      color: var(--brand-700);
      font-size: 16px;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 0 0 0 3px rgb(255 255 255 / 0.18);
      &:focus-visible {
        outline: 2px solid #fff;
        outline-offset: 2px;
      }
    }
  `,
})
export class HomeHeroComponent {
  readonly name = input.required<string>();
  readonly role = input.required<string>();
  readonly online = input(true);
  protected readonly today = format(new Date(), 'EEEE, d MMMM');

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const first = this.name()
      .replace(/^Dr\.\s*/i, '')
      .split(/\s+/)[0];
    const title = /^Dr\./i.test(this.name()) ? 'Dr. ' : '';
    return first ? `${part}, ${title}${first}` : part;
  });
  protected readonly initials = computed(() =>
    this.name()
      .replace(/^Dr\.\s*/i, '')
      .split(/\s+/)
      .map((p) => p[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );
}
