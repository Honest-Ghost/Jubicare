/** Master data contracts (04 §2). */
import { z } from 'zod';
import { MASTER_ENTITIES, type MasterEntity } from '../enums';
import { OPTIONS_SEARCH_LIMIT } from '../constants';
import { IdSchema, ListQueryShape, OptionSchema } from './common';

export const MasterEntitySchema = z.enum(MASTER_ENTITIES);
export const MasterEntityParamsSchema = z.object({ entity: MasterEntitySchema });
export const MasterEntityIdParamsSchema = z.object({ entity: MasterEntitySchema, id: IdSchema });

/**
 * One row shape for every master entity. Parent fields are present only where they apply:
 * districts → state; blocks → district + state; villages → block + district + state.
 */
export const MasterRowSchema = z.object({
  id: IdSchema,
  name: z.string(),
  stateId: IdSchema.optional(),
  stateName: z.string().optional(),
  districtId: IdSchema.optional(),
  districtName: z.string().optional(),
  blockId: IdSchema.optional(),
  blockName: z.string().optional(),
});
export type MasterRow = z.infer<typeof MasterRowSchema>;

export const MasterListQuerySchema = z.object({
  ...ListQueryShape,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
});
export type MasterListQuery = z.infer<typeof MasterListQuerySchema>;

const NameField = z.string().trim().min(1, { error: 'Name is required' }).max(255);

/** Create body per entity; parent ids above the direct parent are derived server-side. */
export const MASTER_CREATE_SCHEMAS = {
  states: z.strictObject({ name: NameField }),
  districts: z.strictObject({ stateId: IdSchema, name: NameField }),
  blocks: z.strictObject({ districtId: IdSchema, name: NameField }),
  villages: z.strictObject({ blockId: IdSchema, name: NameField }),
  diseases: z.strictObject({ name: NameField }),
  symptoms: z.strictObject({ name: NameField }),
  medicines: z.strictObject({ name: NameField }),
} as const satisfies Record<MasterEntity, z.ZodObject>;

/** Union accepted by `POST /master/:entity` (the router validates with the entity's own schema). */
export const MasterCreateSchema = z.strictObject({
  name: NameField,
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
});
export type MasterCreate = z.infer<typeof MasterCreateSchema>;
export const MasterUpdateSchema = MasterCreateSchema.partial();
export type MasterUpdate = z.infer<typeof MasterUpdateSchema>;

export const MasterOptionsQuerySchema = z.object({
  stateId: IdSchema.optional(),
  districtId: IdSchema.optional(),
  blockId: IdSchema.optional(),
  q: z.string().trim().max(100).optional(),
});
export type MasterOptionsQuery = z.infer<typeof MasterOptionsQuerySchema>;
export const MASTER_OPTIONS_LIMIT = OPTIONS_SEARCH_LIMIT;

export const OptionItemSchema = z.object({ value: z.string(), label: z.string() });

export const MasterBundleSchema = z.object({
  generatedAt: z.string(),
  states: z.array(MasterRowSchema),
  districts: z.array(MasterRowSchema),
  blocks: z.array(MasterRowSchema),
  villages: z.array(MasterRowSchema),
  diseases: z.array(OptionSchema),
  symptoms: z.array(OptionSchema),
  medicines: z.array(OptionSchema),
  options: z.object({
    employment: z.array(OptionItemSchema),
    income: z.array(OptionItemSchema),
    activityTypes: z.array(OptionItemSchema),
    bloodGroups: z.array(OptionItemSchema),
    categories: z.array(OptionItemSchema),
  }),
});
export type MasterBundle = z.infer<typeof MasterBundleSchema>;
