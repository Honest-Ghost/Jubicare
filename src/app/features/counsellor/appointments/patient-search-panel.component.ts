/** Search by name/mobile and by unique code (+ QR) with result rows; shared by CO-06 and CO-13. */
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LucideArrowRight, LucideDynamicIcon, LucideSearch } from '@lucide/angular';
import { finalize } from 'rxjs';
import { toApiError } from '@core/api/api-error';
import { QrScanButtonComponent } from '@shared/forms/qr-scan';
import { EmptyStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { PersonRowComponent } from '../ui/person-row.component';
import { PatientSearchService, type PatientHit } from './patient-search.service';

@Component({
  selector: 'app-patient-search-panel',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    QrScanButtonComponent,
    PersonRowComponent,
    EmptyStateComponent,
    SkeletonComponent,
    LucideDynamicIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .search-icon {
      margin: 0 4px 0 12px;
      color: var(--text-400);
    }
  `,
  template: `
    <div class="grid gap-3 sm:grid-cols-2">
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Name or mobile</mat-label>
        <svg
          matPrefix
          class="search-icon"
          [lucideIcon]="searchIcon"
          [size]="18"
          aria-hidden="true"
        ></svg>
        <input
          matInput
          [formControl]="text"
          placeholder="e.g. Sunita or 98XXXXXXXX"
          enterkeyhint="search"
          (keydown.enter)="$event.preventDefault(); run('text')"
          autocomplete="off"
        />
        <button
          matIconSuffix
          mat-icon-button
          type="button"
          aria-label="Search by name or mobile"
          (click)="run('text')"
        >
          <svg [lucideIcon]="arrowIcon" [size]="18"></svg>
        </button>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Unique code</mat-label>
        <svg
          matPrefix
          class="search-icon"
          [lucideIcon]="searchIcon"
          [size]="18"
          aria-hidden="true"
        ></svg>
        <input
          matInput
          [formControl]="code"
          placeholder="PART1-PART2-1"
          autocapitalize="characters"
          enterkeyhint="search"
          (keydown.enter)="$event.preventDefault(); run('code')"
          autocomplete="off"
        />
        <app-qr-scan-button
          matIconSuffix
          (scanned)="code.setValue($event); run('code')"
          label="Scan unique code QR"
        />
      </mat-form-field>
    </div>
    @if (isBusy()) {
      <div class="card p-3"><app-skeleton [rows]="3" [height]="40" /></div>
    } @else if (error()) {
      <p class="rounded-xl bg-red-50 px-3 py-2 text-sm text-danger" role="alert">{{ error() }}</p>
    } @else if (results(); as rows) {
      @if (rows.length) {
        <ul class="grid gap-2" role="list" aria-label="Search results">
          @for (r of rows; track r.id) {
            <li>
              <app-person-row
                [name]="r.name"
                [gender]="r.gender"
                [meta]="r.villageName + (r.contactNo ? ' · ' + r.contactNo : '')"
                [sub]="r.uniqueCode ?? ''"
                (selected)="picked.emit(r)"
              >
                @if (r.isOffline) {
                  <span class="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900"
                    >from device</span
                  >
                }
              </app-person-row>
            </li>
          }
        </ul>
      } @else {
        <app-empty-state
          title="No patient found"
          [hint]="
            isOffline()
              ? 'Offline search uses downloaded data. Download master data when online.'
              : 'Try another name, mobile or code.'
          "
        />
      }
    }
  `,
})
export class PatientSearchPanelComponent {
  private readonly search = inject(PatientSearchService);
  readonly isOffline = input(false);
  readonly villageName = input<string | undefined>(undefined);
  readonly picked = output<PatientHit>();
  protected readonly searchIcon = LucideSearch;
  protected readonly arrowIcon = LucideArrowRight;
  protected readonly text = new FormControl('', { nonNullable: true });
  protected readonly code = new FormControl('', { nonNullable: true });
  protected readonly results = signal<PatientHit[] | null>(null);
  protected readonly isBusy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected run(by: 'text' | 'code'): void {
    const value = (by === 'text' ? this.text.value : this.code.value).trim();
    if (!value) return;
    this.isBusy.set(true);
    this.error.set(null);
    this.search
      .search(
        by === 'text'
          ? { text: value, villageName: this.villageName() }
          : { code: value.toUpperCase(), villageName: this.villageName() },
        this.isOffline(),
      )
      .pipe(finalize(() => this.isBusy.set(false)))
      .subscribe({
        next: (rows) => this.results.set(rows),
        error: (e: unknown) => this.error.set(toApiError(e).message),
      });
  }
}
