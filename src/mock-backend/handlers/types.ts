/** Typed handler contract: the router validates input with the endpoint's Zod schemas first. */
import type { z } from 'zod';
import type { ApiRouteId, API_ROUTES } from '@contracts/routes';
import type { ENDPOINT_SCHEMAS } from '@contracts/endpoint-schemas';
import type { JubicareDb } from '../db';
import type { AuthContext } from '../services/auth-context';

type Schemas = typeof ENDPOINT_SCHEMAS;
type Part<Id extends ApiRouteId, K extends 'params' | 'query' | 'body'> =
  Schemas[Id] extends Readonly<Record<K, infer S extends z.ZodType>> ? z.output<S> : undefined;
type AuthFor<Id extends ApiRouteId> = (typeof API_ROUTES)[Id]['access'] extends 'public'
  ? AuthContext | null
  : AuthContext;

/** Prototype stand-in for the HttpOnly refresh cookie (A-27). */
export interface CookieJar {
  get(): string | null;
  set(value: string): void;
  clear(): void;
}

export interface MockEnvironment {
  readonly cookieJar: CookieJar;
  /** E2E only: publishes the captcha answer for Playwright (07 §2). */
  readonly onCaptchaIssued?: (answer: string) => void;
}

export interface HandlerInput<Id extends ApiRouteId> {
  readonly db: JubicareDb;
  readonly params: Part<Id, 'params'>;
  readonly query: Part<Id, 'query'>;
  readonly body: Part<Id, 'body'>;
  readonly auth: AuthFor<Id>;
  readonly env: MockEnvironment;
  /** Raw body (multipart uploads read the file from here). */
  readonly rawBody: unknown;
}

export type HandlerResult =
  | { readonly kind: 'json'; readonly body: { data: unknown; meta?: unknown } }
  | { readonly kind: 'csv'; readonly filename: string; readonly content: string }
  | { readonly kind: 'file'; readonly blob: Blob };

export type Handler<Id extends ApiRouteId> = (input: HandlerInput<Id>) => Promise<HandlerResult>;
export type HandlerMap = { [Id in ApiRouteId]?: Handler<Id> };

export const json = (data: unknown, meta?: unknown): HandlerResult => ({
  kind: 'json',
  body: meta === undefined ? { data } : { data, meta },
});
export const csvFile = (filename: string, content: string): HandlerResult => ({
  kind: 'csv',
  filename,
  content,
});
export const file = (blob: Blob): HandlerResult => ({ kind: 'file', blob });
