/**
 * The endpoint catalog: method, path pattern and allowed roles for every endpoint in
 * docs/04_API_CONTRACT.md. This table IS the RBAC matrix (04 §11). Zod-free, so the Angular
 * app can build URLs from it; the mock router and the OpenAPI generator join it with
 * `ENDPOINT_SCHEMAS` (same keys) for validation and documentation.
 */
import type { Role } from './enums';
import { API_ROUTES } from './route-table';

export { API_ROUTES };

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';
/** `public` = no token; `any` = any authenticated role; otherwise an explicit allow-list. */
export type RouteAccess = 'public' | 'any' | readonly Role[];

export interface RouteDef {
  readonly method: HttpMethod;
  readonly path: string;
  readonly access: RouteAccess;
  readonly tag: string;
  readonly summary: string;
}

export type ApiRouteId = keyof typeof API_ROUTES;

type ParamNames<P extends string> = P extends `${string}:${infer Name}/${infer Rest}`
  ? Name | ParamNames<`/${Rest}`>
  : P extends `${string}:${infer Name}`
    ? Name
    : never;

/** Path params required by a route, derived from its pattern (e.g. `/patients/:id` → `{ id }`). */
export type RouteParams<Id extends ApiRouteId> = Record<
  ParamNames<(typeof API_ROUTES)[Id]['path']>,
  string
>;

/** Builds a concrete path from a route id and its params (values are URL-encoded). */
export function apiPath<Id extends ApiRouteId>(
  id: Id,
  ...args: keyof RouteParams<Id> extends never ? [] : [RouteParams<Id>]
): string {
  const params = (args[0] ?? {}) as Record<string, string>;
  return API_ROUTES[id].path.replace(/:([A-Za-z]+)/g, (_m, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Missing path param "${name}" for ${id}`);
    return encodeURIComponent(value);
  });
}

/** True when `role` may call the route (used by the mock router and contract tests). */
export function canAccess(route: RouteDef, role: Role | null): boolean {
  if (route.access === 'public') return true;
  if (role === null) return false;
  return route.access === 'any' || route.access.includes(role);
}
