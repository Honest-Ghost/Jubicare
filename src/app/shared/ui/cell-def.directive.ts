/** Custom cell template: `<ng-template appCell="image" let-row>…</ng-template>`. */
import { Directive, TemplateRef, inject, input } from '@angular/core';

@Directive({ selector: 'ng-template[appCell]' })
export class CellDefDirective<T = unknown> {
  readonly key = input.required<string>({ alias: 'appCell' });
  readonly template = inject<TemplateRef<{ $implicit: T }>>(TemplateRef);
}
