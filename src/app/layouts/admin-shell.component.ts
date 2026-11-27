/**
 * AdminShell (05 §2.2, redesigned): slim sticky top bar with grouped dropdown panels,
 * Ctrl/⌘+K command palette, quick-create menu and account menu. Drawer below 1024 px.
 * Sponsor/partner logos live in the footer “supported by” strip and the account menu.
 */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideChevronDown,
  LucideDynamicIcon,
  LucideLogOut,
  LucideMenu,
  LucidePlus,
  LucideSearch,
  LucideUserRound,
} from '@lucide/angular';
import { filter, map } from 'rxjs';
import { ROLE_LABELS } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';
import { injectMediaQuery, MQ } from '@shared/ui/breakpoints';
import { ADMIN_CREATE, ADMIN_NAV, type NavGroup } from './admin-nav';
import { BrandLogoComponent } from './brand-logos.component';
import { CommandPaletteComponent } from './command-palette.component';

@Component({
  selector: 'app-admin-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatMenuModule,
    MatSidenavModule,
    MatTooltipModule,
    LucideDynamicIcon,
    BrandLogoComponent,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onHotkey($event)' },
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly nav = ADMIN_NAV;
  protected readonly create = ADMIN_CREATE;
  protected readonly home = PATHS.admin.dashboard;
  protected readonly icons = {
    menu: LucideMenu,
    chevron: LucideChevronDown,
    logout: LucideLogOut,
    user: LucideUserRound,
    search: LucideSearch,
    plus: LucidePlus,
  };
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly isCompact = injectMediaQuery(MQ.BELOW_DESKTOP);
  protected readonly drawerOpen = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly isMac = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '');
  protected readonly initials = computed(() =>
    (this.auth.user()?.name ?? 'A')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join(''),
  );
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

  protected openPalette(): void {
    if (this.dialog.getDialogById('command-palette')) return;
    this.dialog.open(CommandPaletteComponent, {
      id: 'command-palette',
      panelClass: 'palette-panel',
      position: { top: '12vh' },
      maxWidth: 'none',
      autoFocus: false,
    });
  }

  protected onHotkey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.openPalette();
    }
  }

  private isGroupActive(g: NavGroup, url: string): boolean {
    return (
      (g.link ? url.startsWith(g.link) : false) ||
      (g.children ?? []).some((c) => url.startsWith(c.link))
    );
  }
}
