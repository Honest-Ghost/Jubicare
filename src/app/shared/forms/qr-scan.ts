/**
 * QR scan (01 §10): uses BarcodeDetector + getUserMedia when available, otherwise a manual-entry
 * fallback. Native scanning plugin wiring is a Capacitor-phase follow-up.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  type AfterViewInit,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LucideDynamicIcon, LucideQrCode } from '@lucide/angular';
import { FORM_FIELD_DEFAULTS } from './form-field-defaults';

interface DetectorLike {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (opts: { formats: string[] }) => DetectorLike;

@Component({
  selector: 'app-qr-scan-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Scan QR code</h2>
    <mat-dialog-content>
      @if (isCameraOn()) {
        <video
          #video
          class="aspect-square w-full rounded-xl bg-black object-cover"
          playsinline
          muted
          aria-label="Camera preview"
        ></video>
      } @else {
        <p class="mb-3 text-sm text-ink-600">{{ message() }}</p>
      }
      <mat-form-field appearance="outline" class="mt-3"
        ><mat-label>Enter code manually</mat-label
        ><input matInput [formControl]="manual" placeholder="PART1-PART2-1"
      /></mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="!manual.value.trim()"
        (click)="ref.close(manual.value.trim())"
      >
        Use code
      </button>
    </mat-dialog-actions>
  `,
})
export class QrScanDialogComponent implements AfterViewInit {
  protected readonly ref = inject<MatDialogRef<QrScanDialogComponent, string>>(MatDialogRef);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  protected readonly manual = new FormControl('', { nonNullable: true });
  protected readonly isCameraOn = signal(false);
  protected readonly message = signal(
    'Camera scanning is not supported on this device. Enter the code instead.',
  );
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  async ngAfterViewInit(): Promise<void> {
    const Detector = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) return;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      this.isCameraOn.set(true);
      queueMicrotask(() => this.startScan(new Detector({ formats: ['qr_code'] })));
    } catch {
      this.message.set('Camera permission was denied. Enter the code instead.');
    }
  }

  private startScan(detector: DetectorLike): void {
    const el = this.video()?.nativeElement;
    if (!el || !this.stream) return;
    el.srcObject = this.stream;
    void el.play();
    this.timer = setInterval(async () => {
      const [hit] = await detector.detect(el).catch(() => []);
      if (hit?.rawValue) this.ref.close(hit.rawValue);
    }, 400);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
  }
}

@Component({
  selector: 'app-qr-scan-button',
  imports: [MatButtonModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button mat-icon-button type="button" [attr.aria-label]="label()" (click)="open()">
    <svg [lucideIcon]="icon" [size]="22"></svg>
  </button>`,
})
export class QrScanButtonComponent {
  private readonly dialog = inject(MatDialog);
  protected readonly icon = LucideQrCode;
  readonly label = input('Scan QR code');
  readonly scanned = output<string>();

  open(): void {
    this.dialog
      .open<QrScanDialogComponent, unknown, string>(QrScanDialogComponent, {
        width: '420px',
        maxWidth: '94vw',
      })
      .afterClosed()
      .subscribe((code) => code && this.scanned.emit(code));
  }
}
