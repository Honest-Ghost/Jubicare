// `pnpm contracts:validate` — validates docs/handoff/openapi.yaml against the OpenAPI 3.1 spec.
import SwaggerParser from '@apidevtools/swagger-parser';
const api = await SwaggerParser.validate('docs/handoff/openapi.yaml');
const ops = Object.values(api.paths ?? {}).reduce((n, p) => n + Object.keys(p).length, 0);
console.warn(`openapi.yaml valid: ${Object.keys(api.paths ?? {}).length} paths, ${ops} operations`);
