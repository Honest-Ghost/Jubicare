/**
 * Renders an image from an authenticated `/files/:id` path (fetched with the bearer token as a
 * Blob → object URL, revoked on change/destroy, 02 §7.1). Data URIs / absolute URLs pass through.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ApiClient } from '@core/api/api-client';

@Component({
  selector: 'app-secure-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (url()) {
      <img
        [src]="url()"
        [alt]="alt()"
        [width]="width()"
        [height]="height()"
        loading="lazy"
        decoding="async"
        [class]="imgClass()"
      />
    } @else {
      <span
        class="block animate-pulse rounded bg-slate-100"
        [style.width.px]="width()"
        [style.height.px]="height()"
        aria-hidden="true"
      ></span>
    }
  `,
})
export class SecureImageComponent {
  private readonly api = inject(ApiClient);
  readonly src = input<string | null>(null);
  readonly alt = input.required<string>();
  readonly width = input(96);
  readonly height = input(96);
  readonly imgClass = input('object-cover rounded-lg');
  protected readonly url = signal<string | null>(null);
  private objectUrl: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revoke());
    effect((onCleanup) => {
      const src = this.src();
      this.revoke();
      if (!src) return this.url.set(null);
      if (!src.startsWith('/files/')) return this.url.set(src);
      const sub = this.api.fileBlob(src).subscribe({
        next: (blob) => {
          this.objectUrl = URL.createObjectURL(blob);
          this.url.set(this.objectUrl);
        },
        error: () => this.url.set(null),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  private revoke(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }
}
