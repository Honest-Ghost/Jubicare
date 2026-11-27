/** CO-12 Smart Clinic: Family Registration and Checkup. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucideStethoscope, LucideUsers } from '@lucide/angular';
import { PATHS } from '@core/config/app-paths';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-smart-clinic',
  imports: [HomeTileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-3 sm:grid-cols-2">
      <app-home-tile
        label="Family Registration"
        [icon]="familyIcon"
        [link]="P.familyNew"
        [tall]="true"
      />
      <app-home-tile label="Checkup" [icon]="checkupIcon" [link]="P.checkup" [tall]="true" />
    </div>
  `,
})
export class SmartClinicComponent {
  protected readonly P = PATHS.counsellor;
  protected readonly familyIcon = LucideUsers;
  protected readonly checkupIcon = LucideStethoscope;
}
