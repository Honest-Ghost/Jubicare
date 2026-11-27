/** CO-16 Nutrition Growth — placeholder (A-16): the original screen was not provided. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucideBaby } from '@lucide/angular';
import { EmptyStateComponent } from '@shared/ui/states.component';

@Component({
  selector: 'app-nutrition-growth',
  imports: [EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="card">
    <app-empty-state
      title="This module is being defined"
      hint="Nutrition Growth will be added once its screens are confirmed."
      [icon]="icon"
    />
  </section>`,
})
export class NutritionGrowthComponent {
  protected readonly icon = LucideBaby;
}
