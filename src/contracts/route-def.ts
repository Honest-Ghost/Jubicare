/** Shared building blocks of the endpoint table (role lists + the `r()` route builder). */
import type { HttpMethod, RouteAccess, RouteDef } from './routes';

export const A = ['ADMIN'] as const;
export const C = ['COUNSELLOR'] as const;
export const D = ['DOCTOR'] as const;
export const P = ['PHARMACIST'] as const;
export const ALL = ['ADMIN', 'COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;

/** Keeps the literal path type so `apiPath()` can type-check its params. */
export const r = <P extends string>(
  method: HttpMethod,
  path: P,
  access: RouteAccess,
  tag: string,
  summary: string,
) => ({ method, path, access, tag, summary }) as const satisfies RouteDef;

/** The three field roles (counsellor, doctor, pharmacist). */
export const FIELD = ['COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;
