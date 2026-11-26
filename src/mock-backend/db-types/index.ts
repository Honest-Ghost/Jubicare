/**
 * Row types of the mock database — one per table in docs/03_DATA_MODEL.md (camelCase fields,
 * numeric ids like MySQL BIGINT; ids become strings only at the API boundary).
 * Booleans mirror TINYINT(1).
 */
export type * from './identity';
export type * from './clinical';
export type * from './operations';

/** Insert shape: auto-increment id optional. */
export type NewRow<T extends { id: number }> = Omit<T, 'id'> & { id?: number };
