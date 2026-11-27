/** CO-08 Activity form model + mapper (Save = DRAFT, Submit = SUBMITTED). */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  LIMITS,
  type ActivityCreate,
  type ActivityRow,
  type ActivityStatus,
  type ActivityType,
} from '@contracts';
import { AppValidators } from '@shared/forms/validators';

const req = Validators.required;

export function createActivityForm() {
  return new FormGroup({
    type: new FormControl<ActivityType | null>(null, req),
    villageId: new FormControl<string | null>(null, req),
    topic: new FormControl('', {
      nonNullable: true,
      validators: [req, Validators.maxLength(LIMITS.TOPIC_MAX)],
    }),
    totalMale: new FormControl<number | null>(null, [
      req,
      AppValidators.range(LIMITS.HEADCOUNT, 'Number of male'),
    ]),
    totalFemale: new FormControl<number | null>(null, [
      req,
      AppValidators.range(LIMITS.HEADCOUNT, 'Number of female'),
    ]),
    photoIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: AppValidators.minItems(1, 'Take at least one photo'),
    }),
  });
}
export type ActivityForm = ReturnType<typeof createActivityForm>;

export function patchFromActivity(form: ActivityForm, a: ActivityRow): void {
  form.patchValue({
    type: a.type,
    villageId: a.villageId,
    topic: a.topic,
    totalMale: a.totalMale,
    totalFemale: a.totalFemale,
    photoIds: a.photos.map((p) => p.id),
  });
}

export function toActivityRequest(form: ActivityForm, status: ActivityStatus): ActivityCreate {
  const v = form.getRawValue();
  return {
    type: v.type as ActivityType,
    villageId: v.villageId as string,
    topic: v.topic.trim(),
    totalMale: Number(v.totalMale),
    totalFemale: Number(v.totalFemale),
    photoIds: v.photoIds,
    status,
  };
}
