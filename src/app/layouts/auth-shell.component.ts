/**
 * SH-01 layout (redesign): story panel (mission, programme pillars, village illustration,
 * supporters) beside the sign-in form on desktop; compact brand header over the form on phones.
 */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
  LucideBaby,
  LucideDynamicIcon,
  LucidePill,
  LucideShieldCheck,
  LucideStethoscope,
} from '@lucide/angular';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';
import { BrandLogoComponent } from './brand-logos.component';
import { VillageSceneComponent } from './village-scene.component';

@Component({
  selector: 'app-auth-shell',
  imports: [RouterOutlet, BrandLogoComponent, VillageSceneComponent, LucideDynamicIcon],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-shell.component.html',
  styleUrl: './auth-shell.component.scss',
})
export class AuthShellComponent {
  protected readonly year = new Date().getFullYear();
  protected readonly pillars = [
    { label: 'Doorstep doctor consultations', icon: LucideStethoscope },
    { label: 'Free medicines, delivered home', icon: LucidePill },
    { label: 'Maternal care follow-up', icon: LucideBaby },
    { label: 'Secure patient records', icon: LucideShieldCheck },
  ];
}
