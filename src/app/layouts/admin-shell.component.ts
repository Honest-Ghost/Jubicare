/** AdminShell (05 §2.2): white top bar with dropdown menus ≥ 1024 px; drawer with accordion below. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideChevronDown,
  LucideDynamicIcon,
  LucideLogOut,
  LucideMenu,
  LucideUserRound,
} from '@lucide/angular';
import { filter, map } from 'rxjs';
import { ROLE_LABELS } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { injectMediaQuery, MQ } from '@shared/ui/breakpoints';
import { ADMIN_NAV, type NavGroup } from './admin-nav';
import { BrandLogoComponent } from './brand-logos.component';

@Component({
  selector: 'app-admin-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatMenuModule,
    MatSidenavModule,
    LucideDynamicIcon,
    BrandLogoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly nav = ADMIN_NAV;
  protected readonly icons = {
    menu: LucideMenu,
    chevron: LucideChevronDown,
    logout: LucideLogOut,
    user: LucideUserRound,
  };
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly isCompact = injectMediaQuery(MQ.BELOW_DESKTOP);
  protected readonly drawerOpen = signal(false);
  protected readonly expanded = signal<string | null>(null);
  protected readonly year = new Date().getFullYear();
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly activeGroup = computed(
    () => this.nav.find((g) => this.isGroupActive(g, this.url()))?.label ?? null,
  );

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.drawerOpen.set(false));
  }

  private isGroupActive(g: NavGroup, url: string): boolean {
    return (
      (g.link ? url.startsWith(g.link) : false) ||
      (g.children ?? []).some((c) => url.startsWith(c.link))
    );
  }
}
