/** Prefills location controls with the counsellor's scope (first scoped option) when empty. */
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { AbstractControl } from '@angular/forms';
import { concatMap, from } from 'rxjs';
import type { MasterEntity } from '@contracts';
import { MasterOptionsApi } from '@core/api/master-options.api';

export type ScopeDefaultTargets = Partial<
  Record<'stateId' | 'districtId' | 'blockId' | 'villageId', AbstractControl<string | null>>
>;

const ENTITY: Record<keyof ScopeDefaultTargets, MasterEntity> = {
  stateId: 'states',
  districtId: 'districts',
  blockId: 'blocks',
  villageId: 'villages',
};

/** Sets parents before children (so cascades don't clear them); only fills empty controls. */
export function injectScopeDefaults(): (targets: ScopeDefaultTargets) => void {
  const api = inject(MasterOptionsApi);
  const destroyRef = inject(DestroyRef);
  return (targets) => {
    const keys = (['stateId', 'districtId', 'blockId', 'villageId'] as const).filter(
      (k) => targets[k] && !targets[k]?.value,
    );
    from(keys)
      .pipe(
        concatMap((k) =>
          api
            .options(ENTITY[k], parentFilter(k, targets))
            .pipe(concatMap((rows) => from([{ k, id: rows[0]?.id ?? null }]))),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(({ k, id }) => id && targets[k]?.setValue(id));
  };
}

function parentFilter(
  key: keyof ScopeDefaultTargets,
  t: ScopeDefaultTargets,
): Record<string, string> {
  const parent =
    key === 'districtId'
      ? 'stateId'
      : key === 'villageId'
        ? 'blockId'
        : key === 'blockId'
          ? 'districtId'
          : null;
  const v = parent ? t[parent]?.value : null;
  return parent && v ? { [parent]: v } : {};
}
