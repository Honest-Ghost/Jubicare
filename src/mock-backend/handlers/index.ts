/** Every endpoint's handler, keyed by route id. A missing key answers 404 (tests assert completeness). */
import { authHandlers } from './auth.handlers';
import { careHandlers } from './care.handlers';
import { masterHandlers } from './master.handlers';
import { operationsHandlers } from './operations.handlers';
import { peopleHandlers } from './people.handlers';
import type { HandlerMap } from './types';

export const HANDLERS: HandlerMap = {
  ...authHandlers,
  ...masterHandlers,
  ...peopleHandlers,
  ...careHandlers,
  ...operationsHandlers,
};
