/** SH-01 layout (05 §2.1): 50/50 split on desktop; 120 px brand strip above the form on phones. */
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BrandLogoComponent } from './brand-logos.component';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';

@Component({
  selector: 'app-auth-shell',
  imports: [RouterOutlet, BrandLogoComponent],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-shell.component.html',
  styleUrl: './auth-shell.component.scss',
})
export class AuthShellComponent {
  protected readonly slides = [
    'Healthcare at every village doorstep',
    'Counsellor → Doctor → Pharmacist, in one app',
    'Works on web and Android',
  ];
  protected readonly active = signal(0);
}
