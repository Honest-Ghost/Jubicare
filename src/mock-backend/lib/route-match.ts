/** Matches `METHOD /path` against the contract route catalog; literal segments win over params. */
import { API_ROUTES, type ApiRouteId, type HttpMethod } from '@contracts/routes';

interface CompiledRoute {
  readonly id: ApiRouteId;
  readonly method: HttpMethod;
  readonly segments: readonly string[];
  readonly literalCount: number;
}

export interface RouteMatch {
  readonly id: ApiRouteId;
  readonly params: Record<string, string>;
}

const COMPILED: readonly CompiledRoute[] = (Object.keys(API_ROUTES) as ApiRouteId[]).map((id) => {
  const segments = API_ROUTES[id].path.split('/').filter(Boolean);
  return {
    id,
    method: API_ROUTES[id].method,
    segments,
    literalCount: segments.filter((s) => !s.startsWith(':')).length,
  };
});

function matchSegments(
  route: CompiledRoute,
  parts: readonly string[],
): Record<string, string> | null {
  if (route.segments.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < parts.length; i++) {
    const seg = route.segments[i] as string;
    const part = parts[i] as string;
    if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(part);
    else if (seg !== part) return null;
  }
  return params;
}

/** Most specific route for the method + path, or null (→ 404). */
export function matchRoute(method: string, path: string): RouteMatch | null {
  const parts = path.split('/').filter(Boolean);
  let best: (RouteMatch & { score: number }) | null = null;
  for (const route of COMPILED) {
    if (route.method !== method) continue;
    const params = matchSegments(route, parts);
    if (params && (!best || route.literalCount > best.score))
      best = { id: route.id, params, score: route.literalCount };
  }
  return best ? { id: best.id, params: best.params } : null;
}
