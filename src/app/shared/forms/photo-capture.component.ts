/**
 * Camera/gallery capture (01 §10): `<input type=file accept=image/* capture>` works in browsers and
 * the Capacitor WebView. Compresses (≤1600 px, JPEG 0.8), uploads, keeps ids in a FormControl,
 * previews via object URLs revoked on remove/destroy. Max N photos.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import type { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { LucideCamera, LucideDynamicIcon, LucideX } from '@lucide/angular';
import { firstValueFrom } from 'rxjs';
import { LIMITS, type AttachmentKind } from '@contracts';
import { ApiClient } from '@core/api/api-client';
import { toApiError } from '@core/api/api-error';
import { compressPhoto, isAllowedImage } from '@core/util/photo-compress';
import { SecureImageComponent } from '../ui/secure-image.component';
import { FormErrorPipe } from './form-error.pipe';

interface Preview {
  readonly id: string;
  readonly src: string;
  readonly isLocal: boolean;
}

@Component({
  selector: 'app-photo-capture',
  imports: [MatButtonModule, LucideDynamicIcon, SecureImageComponent, FormErrorPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './photo-capture.component.html',
})
export class PhotoCaptureComponent {
  private readonly api = inject(ApiClient);
  protected readonly cameraIcon = LucideCamera;
  protected readonly removeIcon = LucideX;
  readonly control = input.required<FormControl<string[]>>();
  readonly kind = input.required<AttachmentKind>();
  readonly label = input('Take Photo');
  readonly max = input<number>(LIMITS.MAX_PHOTOS);
  readonly required = input(true);
  /** Which camera the phone opens: `environment` (back) or `user` (front, for selfies). */
  readonly capture = input<'environment' | 'user'>('environment');
  protected readonly previews = signal<Preview[]>([]);
  protected readonly isUploading = signal(false);
  protected readonly uploadError = signal<string | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() =>
      this.previews().forEach((p) => p.isLocal && URL.revokeObjectURL(p.src)),
    );
  }

  /** Shows already-saved photos when editing (ids → `/files/:id`). */
  syncExisting(): void {
    const known = new Set(this.previews().map((p) => p.id));
    const added = this.control()
      .value.filter((id) => !known.has(id))
      .map((id) => ({ id, src: `/files/${id}`, isLocal: false }));
    if (added.length) this.previews.update((p) => [...p, ...added]);
  }

  protected async onFiles(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []).slice(0, this.max() - this.control().value.length);
    input.value = '';
    this.uploadError.set(null);
    this.isUploading.set(true);
    try {
      for (const file of files) await this.uploadOne(file);
    } catch (e) {
      this.uploadError.set(toApiError(e).message);
    } finally {
      this.isUploading.set(false);
      this.control().markAsTouched();
    }
  }

  protected remove(preview: Preview): void {
    if (preview.isLocal) URL.revokeObjectURL(preview.src);
    this.previews.update((list) => list.filter((p) => p.id !== preview.id));
    this.control().setValue(this.control().value.filter((id) => id !== preview.id));
    this.control().markAsTouched();
  }

  private async uploadOne(file: File): Promise<void> {
    if (!isAllowedImage(file)) throw new Error('Only images can be attached');
    const compressed = await compressPhoto(file);
    const res = await firstValueFrom(this.api.upload(this.kind(), compressed));
    this.previews.update((p) => [
      ...p,
      { id: res.id, src: URL.createObjectURL(compressed), isLocal: true },
    ]);
    this.control().setValue([...this.control().value, res.id]);
  }
}
