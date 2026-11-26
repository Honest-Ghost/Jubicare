/**
 * Public, zod-free surface of the contract for the Angular app: enums, options, constants,
 * route catalog and the TypeScript types inferred from the schemas (type-only re-export,
 * erased at build time so zod never reaches the UI bundle).
 */
export * from './enums';
export * from './options';
export * from './constants';
export * from './routes';
export type * from './schemas';
