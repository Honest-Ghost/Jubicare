/**
 * The mock server: interceptor → router → handler → service → db (02 §4). Behaves like the
 * future PHP API: same paths, RBAC (04 §11), Zod validation, envelopes and error codes.
 */
import { z } from 'zod';
import { API_ROUTES, canAccess, type ApiRouteId } from '@contracts/routes';
import { ENDPOINT_SCHEMAS, type EndpointSchemas } from '@contracts/endpoint-schemas';
import { MASTER_CREATE_SCHEMAS } from '@contracts/schemas/master';
import { ERROR_HTTP_STATUS } from '@contracts/enums';
import type { JubicareDb } from './db';
import { DomainError, notFound } from './lib/errors';
import { matchRoute } from './lib/route-match';
import { issuesToDetails, parseOrThrow } from './lib/validation';
import { ensureSeeded, resetDemoData } from './seed';
import { authenticate } from './services/auth.service';
import { loadAuthContext, type AuthContext } from './services/auth-context';
import type { HandlerMap, HandlerResult, MockEnvironment } from './handlers/types';

export interface MockRequest {
  readonly method: string;
  /** Path after the API base, may include a query string (e.g. `/patients?page=2`). */
  readonly url: string;
  readonly authorization: string | null;
  readonly body: unknown;
}

export type MockResponse =
  | { readonly status: number; readonly kind: 'json'; readonly body: unknown }
  | {
      readonly status: 200;
      readonly kind: 'blob';
      readonly body: Blob;
      readonly filename?: string;
    };

export interface RouterOptions {
  readonly env: MockEnvironment;
  /** Validate every JSON response against its contract schema (tests: throw; dev: log). */
  readonly responseCheck: 'throw' | 'log' | 'off';
}

const DEMO_RESET_PATH = '/__demo/reset';

export class MockRouter {
  constructor(
    private readonly db: JubicareDb,
    private readonly handlers: HandlerMap,
    private readonly options: RouterOptions,
  ) {}

  async handle(req: MockRequest): Promise<MockResponse> {
    const requestId = crypto.randomUUID().slice(0, 8);
    try {
      await ensureSeeded(this.db);
      const [path = '', search = ''] = req.url.split('?');
      if (req.method === 'POST' && path === DEMO_RESET_PATH) {
        await resetDemoData(this.db);
        return { status: 200, kind: 'json', body: { data: null } };
      }
      const match = matchRoute(req.method, path);
      if (!match) throw notFound('Endpoint');
      const result = await this.dispatch(match.id, match.params, new URLSearchParams(search), req);
      return this.toResponse(match.id, result);
    } catch (error) {
      return this.toError(error, requestId);
    }
  }

  private async dispatch(
    id: ApiRouteId,
    rawParams: Record<string, string>,
    search: URLSearchParams,
    req: MockRequest,
  ): Promise<HandlerResult> {
    const route = API_ROUTES[id];
    const bearer = req.authorization?.replace(/^Bearer\s+/i, '') ?? null;
    const auth: AuthContext | null =
      route.access === 'public'
        ? null
        : await loadAuthContext(this.db, await authenticate(this.db, bearer));
    if (!canAccess(route, auth?.user.role ?? null))
      throw new DomainError('FORBIDDEN', 'You do not have access to this resource');
    const schemas: EndpointSchemas = ENDPOINT_SCHEMAS[id];
    const params = schemas.params ? parseOrThrow(schemas.params, rawParams) : undefined;
    const query = schemas.query
      ? parseOrThrow(schemas.query, Object.fromEntries(search))
      : undefined;
    const body = this.parseBody(id, schemas, params, req.body);
    const handler = this.handlers[id] as ((input: unknown) => Promise<HandlerResult>) | undefined;
    if (!handler) throw notFound('Endpoint');
    return handler({
      db: this.db,
      params,
      query,
      body,
      auth,
      env: this.options.env,
      rawBody: req.body,
    });
  }

  private parseBody(
    id: ApiRouteId,
    schemas: EndpointSchemas,
    params: unknown,
    raw: unknown,
  ): unknown {
    if (!schemas.body) return undefined;
    if (schemas.multipart) {
      const form = raw instanceof FormData ? raw : new FormData();
      return parseOrThrow(schemas.body, { kind: form.get('kind') });
    }
    if (id === 'masterCreate') {
      const { entity } = params as { entity: keyof typeof MASTER_CREATE_SCHEMAS };
      return parseOrThrow(MASTER_CREATE_SCHEMAS[entity], raw ?? {});
    }
    return parseOrThrow(schemas.body, raw ?? {});
  }

  private toResponse(id: ApiRouteId, result: HandlerResult): MockResponse {
    if (result.kind === 'csv') {
      return {
        status: 200,
        kind: 'blob',
        body: new Blob([result.content], { type: 'text/csv;charset=utf-8' }),
        filename: result.filename,
      };
    }
    if (result.kind === 'file') return { status: 200, kind: 'blob', body: result.blob };
    this.checkResponse(id, result.body);
    return { status: 200, kind: 'json', body: result.body };
  }

  /** Contract drift guard: the mock must never return a shape the real API would not. */
  private checkResponse(id: ApiRouteId, body: unknown): void {
    const schema = (ENDPOINT_SCHEMAS[id] as EndpointSchemas).response;
    if (!schema || this.options.responseCheck === 'off') return;
    const parsed = (schema as z.ZodType).safeParse(body);
    if (parsed.success) return;
    const message = `[mock] response for ${id} breaks the contract: ${JSON.stringify(issuesToDetails(parsed.error.issues).slice(0, 5))}`;
    if (this.options.responseCheck === 'throw') throw new Error(message);
    console.error(message);
  }

  private toError(error: unknown, requestId: string): MockResponse {
    if (error instanceof DomainError) {
      const body = {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
          requestId,
        },
      };
      return { status: ERROR_HTTP_STATUS[error.code], kind: 'json', body };
    }
    if (this.options.responseCheck === 'throw') throw error;
    console.error('[mock] unhandled error', error);
    return {
      status: 500,
      kind: 'json',
      body: {
        error: { code: 'INTERNAL', message: 'Something went wrong. Please try again.', requestId },
      },
    };
  }
}
