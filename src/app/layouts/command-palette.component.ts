/**
 * Command palette (Ctrl/⌘ + K): jump to any admin page, start a create flow, or open a patient.
 * Keyboard-first: ↑/↓ to move, Enter to open, Esc to close.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  type ElementRef,
  viewChild,
  afterNextRender,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import {
  LucideCornerDownLeft,
  LucideDynamicIcon,
  LucidePlus,
  LucideSearch,
  LucideUserRound,
  type LucideIcon,
} from '@lucide/angular';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PATHS } from '@core/config/app-paths';
import { PatientsApi } from '@core/api/people.api';
import { ADMIN_CREATE, ADMIN_DESTINATIONS } from './admin-nav';

interface PaletteItem {
  readonly id: string;
  readonly group: 'Pages' | 'Create' | 'Patients';
  readonly label: string;
  readonly hint: string;
  readonly icon: LucideIcon;
  readonly link: string;
}

const PAGES: readonly PaletteItem[] = ADMIN_DESTINATIONS.map((d) => ({
  id: `p:${d.link}`,
  group: 'Pages',
  label: d.label,
  hint: d.hint,
  icon: d.icon,
  link: d.link,
}));
const CREATE: readonly PaletteItem[] = ADMIN_CREATE.map((d) => ({
  id: `c:${d.link}`,
  group: 'Create',
  label: `New ${d.label.toLowerCase()}`,
  hint: d.hint,
  icon: LucidePlus,
  link: d.link,
}));

@Component({
  selector: 'app-command-palette',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './command-palette.component.scss',
  template: `
    <div class="palette" role="dialog" aria-label="Search and commands" (keydown)="onKey($event)">
      <div class="search">
        <svg [lucideIcon]="icons.search" [size]="18" aria-hidden="true"></svg>
        <input
          #input
          type="text"
          placeholder="Search pages, actions or patients…"
          aria-label="Search"
          role="combobox"
          aria-controls="palette-list"
          [attr.aria-activedescendant]="active()?.id"
          aria-expanded="true"
          autocomplete="off"
          [value]="query()"
          (input)="query.set($any($event.target).value); cursor.set(0)"
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="palette-list" class="list" role="listbox">
        @for (item of items(); track item.id; let i = $index) {
          @if (items()[i - 1]?.group !== item.group) {
            <li class="group" role="presentation">{{ item.group }}</li>
          }
          <li
            [id]="item.id"
            role="option"
            class="item"
            [class.active]="i === cursor()"
            [attr.aria-selected]="i === cursor()"
            tabindex="-1"
            (mouseenter)="cursor.set(i)"
            (click)="open(item)"
            (keydown.enter)="open(item)"
          >
            <span class="ico"><svg [lucideIcon]="item.icon" [size]="16"></svg></span>
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium text-ink-900">{{ item.label }}</span>
              <span class="block truncate text-xs text-ink-400">{{ item.hint }}</span>
            </span>
            @if (i === cursor()) {
              <svg [lucideIcon]="icons.enter" [size]="14" class="text-ink-400"></svg>
            }
          </li>
        } @empty {
          <li class="empty">No matches for “{{ query() }}”.</li>
        }
      </ul>
      <footer class="foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
        <span><kbd>Enter</kbd> to open</span>
      </footer>
    </div>
  `,
})
export class CommandPaletteComponent {
  private readonly ref = inject(MatDialogRef<CommandPaletteComponent>);
  private readonly router = inject(Router);
  private readonly patientsApi = inject(PatientsApi);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  protected readonly icons = {
    search: LucideSearch,
    enter: LucideCornerDownLeft,
  };
  protected readonly query = signal('');
  protected readonly cursor = signal(0);

  /** Live patient lookup once the query looks like a name, ID or phone (≥ 2 chars). */
  private readonly patients = toSignal(
    toObservable(this.query).pipe(
      map((q) => q.trim()),
      debounceTime(200),
      distinctUntilChanged(),
      switchMap((q) =>
        q.length < 2
          ? of([] as PaletteItem[])
          : this.patientsApi.list({ q, page: 1, pageSize: 5 }).pipe(
              map((page) =>
                page.items.map<PaletteItem>((p) => ({
                  id: `pt:${p.id}`,
                  group: 'Patients',
                  label: p.name,
                  hint: `${p.displayId} · ${p.villageName}, ${p.districtName}`,
                  icon: LucideUserRound,
                  link: `${PATHS.admin.patients}/${p.id}`,
                })),
              ),
              catchError(() => of([] as PaletteItem[])),
            ),
      ),
    ),
    { initialValue: [] as PaletteItem[] },
  );

  protected readonly items = computed(() => {
    const q = this.query().trim().toLowerCase();
    const match = (i: PaletteItem) =>
      !q || i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q);
    return [...PAGES.filter(match), ...CREATE.filter(match), ...this.patients()];
  });
  protected readonly active = computed(() => this.items()[this.cursor()] ?? null);

  constructor() {
    afterNextRender(() => this.input().nativeElement.focus());
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.items().length;
    if (e.key === 'ArrowDown' && n) {
      e.preventDefault();
      this.cursor.set((this.cursor() + 1) % n);
    } else if (e.key === 'ArrowUp' && n) {
      e.preventDefault();
      this.cursor.set((this.cursor() - 1 + n) % n);
    } else if (e.key === 'Enter') {
      const item = this.active();
      if (item) {
        e.preventDefault();
        this.open(item);
      }
    }
  }

  protected open(item: PaletteItem): void {
    this.ref.close();
    void this.router.navigateByUrl(item.link);
  }
}
