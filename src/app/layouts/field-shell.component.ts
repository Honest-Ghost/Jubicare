/**
 * FieldShell (05 §2.3): sticky brand app bar (hamburger on home, back arrow inside), page title from
 * route data, drawer with avatar + role, offline banner, Technology Partner credit.
 */
import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatDialog, type MatDialogRef } from '@angular/material/dialog';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSidenavModule } from '@angular/material/sidenav';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
  type ActivatedRouteSnapshot,
} from '@angular/router';
import {
  LucideArrowLeft,
  LucideDynamicIcon,
  LucideLogOut,
  LucideMenu,
  LucideRefreshCw,
  LucideWifiOff,
} from '@lucide/angular';
import { filter, map, startWith } from 'rxjs';
import { ROLE_LABELS, type StaffRole } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { OnlineStatusService } from '@core/util/online-status.service';
import { FIELD_NAV, FIELD_TABS } from './field-nav';
import { ShellActions } from './shell-actions.service';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';
import { BrandLogoComponent } from './brand-logos.component';
import { TermsDialogComponent } from '../features/auth/terms/terms-dialog.component';

interface ShellData {
  readonly title: string;
  readonly isHome: boolean;
}

function deepestData(route: ActivatedRouteSnapshot): ShellData {
  let r = route;
  while (r.firstChild) r = r.firstChild;
  return {
    title: (r.data['title'] as string | undefined) ?? 'Jubicare',
    isHome: r.data['isHome'] === true,
  };
}

@Component({
  selector: 'app-field-shell',
  imports: [
    BrandLogoComponent,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatButtonModule,
    LucideDynamicIcon,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './field-shell.component.html',
  styleUrl: './field-shell.component.scss',
})
export class FieldShellComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly actions = inject(ShellActions);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly route = inject(ActivatedRoute);
  protected readonly icons = {
    menu: LucideMenu,
    back: LucideArrowLeft,
    refresh: LucideRefreshCw,
    logout: LucideLogOut,
    offline: LucideWifiOff,
  };
  protected readonly drawerOpen = signal(false);
  protected readonly data = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => deepestData(this.route.snapshot)),
    ),
    { initialValue: deepestData(this.route.snapshot) },
  );
  protected readonly items = computed(
    () => FIELD_NAV[(this.auth.role() ?? 'COUNSELLOR') as StaffRole] ?? [],
  );
  protected readonly tabs = computed(
    () => FIELD_TABS[(this.auth.role() ?? 'COUNSELLOR') as StaffRole] ?? [],
  );
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );
  /** Tabs show only on top-level pages, so they never cover a form's sticky action bar. */
  protected readonly showTabs = computed(() => this.tabs().some((t) => t.link === this.path()));
  protected readonly roleLabel = computed(() => ROLE_LABELS[this.auth.role() ?? 'COUNSELLOR']);
  protected readonly initials = computed(() =>
    (this.auth.user()?.name ?? '')
      .replace(/^Dr\.\s*/, '')
      .split(/\s+/)
      .map((p) => p[0] ?? '')
      .join('')
      .slice(0, 2),
  );

  private readonly dialog = inject(MatDialog);
  private termsRef: MatDialogRef<TermsDialogComponent> | null = null;

  constructor() {
    // Terms and Conditions gate: until the user agrees, the app stays behind a modal.
    effect(() => {
      const user = this.auth.user();
      if (user && user.termsAcceptedAt === null && !this.termsRef) {
        this.termsRef = this.dialog.open(TermsDialogComponent, {
          disableClose: true,
          width: '560px',
          maxWidth: '94vw',
          autoFocus: 'dialog',
          ariaLabel: 'Terms and Conditions',
        });
        this.termsRef.afterClosed().subscribe(() => (this.termsRef = null));
      }
    });
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.drawerOpen.set(false));
  }

  protected back(): void {
    if (window.history.length > 1) this.location.back();
    else void this.router.navigateByUrl('/home');
  }
}
