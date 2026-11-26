/** Client-side API shapes (derived from contract types; no duplication of payloads). */
import type { PageMeta } from '@contracts';

/** A page of rows plus the list meta (and any endpoint-specific extras such as counts). */
export interface Page<T, M extends PageMeta = PageMeta> {
  readonly items: T[];
  readonly meta: M;
}

export interface Download {
  readonly blob: Blob;
  readonly filename: string;
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Readonly<Record<string, QueryValue>>;
