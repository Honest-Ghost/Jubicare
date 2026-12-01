/**
 * "My Attendance" (old-app parity, every field role): Mark Check-In opens a short form — date and
 * time (locked), location (staff area, locked), selfie (front camera) + GPS tag — and the history
 * lists past check-ins. One check-in per day; the server is the source of truth for "today".
 * Counsellors also get a link to the daily camp log (MMU km, collection, staff present: CO-07).
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import {
  LucideCalendarDays,
  LucideClipboardList,
  LucideClock,
  LucideDynamicIcon,
  LucideLogIn,
  LucideMapPin,
  LucideX,
} from '@lucide/angular';
import { finalize } from 'rxjs';
import type { CheckIn } from '@contracts';
import { toSignal } from '@angular/core/rxjs-interop';
import { toApiError } from '@core/api/api-error';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { FieldOpsApi } from '@core/api/operations.api';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { getCurrentFix, type GeoResult } from '@core/device/geolocation';
import { formatDate } from '@core/util/date';
import { injectPagedList, type FilterValues } from '@shared/data/paged-list';
import { PhotoCaptureComponent } from '@shared/forms/photo-capture.component';
import { AppValidators } from '@shared/forms/validators';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { SecureImageComponent } from '@shared/ui/secure-image.component';
import { ToastService } from '@shared/ui/toast.service';
import { ShellActions } from '../../layouts/shell-actions.service';

@Component({
  selector: 'app-my-attendance',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    RouterLink,
    LucideDynamicIcon,
    PhotoCaptureComponent,
    SearchListComponent,
    CellDefDirective,
    SecureImageComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-attendance.component.html',
  styleUrl: './my-attendance.component.scss',
})
export class MyAttendanceComponent {
  private readonly api = inject(FieldOpsApi);
  private readonly auth = inject(AuthStore);
  private readonly toast = inject(ToastService);
  private readonly shell = inject(ShellActions);
  private readonly options = inject(MasterOptionsApi);
  protected readonly i = {
    checkIn: LucideLogIn,
    close: LucideX,
    date: LucideCalendarDays,
    time: LucideClock,
    pin: LucideMapPin,
    log: LucideClipboardList,
  };
  protected readonly campLogLink = PATHS.counsellor.attendance;
  protected readonly isCounsellor = computed(() => this.auth.user()?.role === 'COUNSELLOR');
  protected readonly list = injectPagedList<CheckIn, FilterValues>({
    fetch: (q) => this.api.checkIns(q),
    defaults: {},
    append: true,
    syncUrl: false,
  });
  protected readonly trackBy = (r: CheckIn) => r.id;
  protected readonly checkedInToday = computed<boolean | null>(() => {
    const meta = this.list.meta() as { checkedInToday?: boolean } | null;
    return meta?.checkedInToday ?? null;
  });

  protected readonly isOpen = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly now = signal(new Date());
  protected readonly photo = new FormControl<string[]>([], {
    nonNullable: true,
    validators: AppValidators.minItems(1, 'Take a selfie to check in'),
  });
  private readonly geo = signal<GeoResult | 'locating' | null>(null);
  protected readonly geoState = computed(() => {
    const g = this.geo();
    return g === null || g === 'locating' ? (g ?? 'idle') : g.ok ? 'ok' : g.reason;
  });
  protected readonly fix = computed(() => {
    const g = this.geo();
    return g && g !== 'locating' && g.ok ? g.fix : null;
  });

  protected readonly todayLabel = computed(() => formatDate(this.now(), 'PROFILE'));
  protected readonly timeLabel = computed(() =>
    this.now().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
  );
  /** "<District> MMU" from the staff's scope (old app: "Talegaon MMU"). */
  private readonly districts = toSignal(this.options.options('districts'), { initialValue: [] });
  protected readonly areaLabel = computed(() => {
    const ids = this.auth.me()?.scope.districtIds ?? [];
    const names = this.districts()
      .filter((d) => ids.includes(d.id))
      .map((d) => d.name);
    return names.length ? `${names.join(', ')} MMU` : 'My area';
  });

  constructor() {
    effect(() => {
      this.shell.refreshTick();
      this.list.load();
    });
  }

  protected open(): void {
    this.now.set(new Date());
    this.photo.reset([]);
    this.isOpen.set(true);
    void this.locate();
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  protected async locate(): Promise<void> {
    this.geo.set('locating');
    this.geo.set(await getCurrentFix());
  }

  protected submit(): void {
    if (this.photo.invalid) {
      this.photo.markAsTouched();
      return;
    }
    const fix = this.fix();
    this.isSaving.set(true);
    this.api
      .checkIn({
        photoId: this.photo.value[0] as string,
        latitude: fix?.latitude ?? null,
        longitude: fix?.longitude ?? null,
      })
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Checked in');
          this.isOpen.set(false);
          this.list.load();
        },
        error: (e: unknown) => {
          const err = toApiError(e);
          this.toast.error(err.message);
          if (err.code === 'CONFLICT') {
            this.isOpen.set(false);
            this.list.load();
          }
        },
      });
  }

  protected asRow(row: unknown): CheckIn {
    return row as CheckIn;
  }
  protected dayLabel(r: CheckIn): string {
    return formatDate(r.date, 'PROFILE');
  }
  protected clock(iso: string): string {
    return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}
