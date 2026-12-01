/** CO-08 Activity form model + mapper (Save = DRAFT, Submit = SUBMITTED). */
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  LIMITS,
  type ActivityCreate,
  type ActivityRow,
  type ActivityStatus,
  type ActivityType,
} from '@contracts';
import { isoDate } from '@core/util/date';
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
    venue: new FormControl<string | null>(null, Validators.maxLength(200)),
    activityDate: new FormControl<Date | null>(new Date(), req),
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
    venue: a.venue,
    activityDate: new Date(`${a.activityDate}T12:00:00`),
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
    venue: v.venue?.trim() || null,
    activityDate: v.activityDate ? isoDate(v.activityDate) : null,
    totalMale: Number(v.totalMale),
    totalFemale: Number(v.totalFemale),
    photoIds: v.photoIds,
    status,
  };
}
