/** Image preview dialog (AD-15 thumbnails, photo previews). */
import { ChangeDetectionStrategy, Component, inject, Injectable } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SecureImageComponent } from './secure-image.component';

interface LightboxData {
  readonly src: string;
  readonly alt: string;
}

@Component({
  selector: 'app-lightbox',
  imports: [MatDialogModule, MatButtonModule, SecureImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-dialog-content class="!p-2">
      <app-secure-image
        [src]="data.src"
        [alt]="data.alt"
        [width]="720"
        [height]="480"
        imgClass="max-h-[75vh] w-full object-contain rounded-lg"
      />
    </mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-button type="button" mat-dialog-close cdkFocusInitial>
        Close
      </button></mat-dialog-actions
    >
  `,
})
export class LightboxComponent {
  protected readonly data = inject<LightboxData>(MAT_DIALOG_DATA);
}

@Injectable({ providedIn: 'root' })
export class LightboxService {
  private readonly dialog = inject(MatDialog);
  open(src: string, alt: string): void {
    this.dialog.open(LightboxComponent, { data: { src, alt }, maxWidth: '96vw', width: '760px' });
  }
}
