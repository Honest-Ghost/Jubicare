// @ts-check
// Lint gates from 02 §5 (clean code) and 02 §2 (layer boundaries).
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

const MOCK_IMPORT_BAN = {
  group: ['@mock/*', '**/mock-backend/**'],
  message: 'App code must not import the mock backend. Only src/app/mock-loader.ts may (02 §2).',
};

export default defineConfig([
  { ignores: ['dist/**', 'node_modules/**', 'android/**', '.angular/**', 'docs/**'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': 'allow-with-description' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
      'no-restricted-imports': ['error', { patterns: [MOCK_IMPORT_BAN] }],
    },
  },
  {
    // The only door into the mock (dynamic import, compiled out of production builds).
    files: ['src/app/mock-loader.ts', 'src/main.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // The mock is a stand-in server: it may only depend on contracts.
    files: ['src/mock-backend/**/*.ts', 'scripts/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@features/*', '@shared/*', '@core/*', '@layouts/*'], message: 'The mock may only import @contracts (02 §2).' }] },
      ],
    },
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [MOCK_IMPORT_BAN, { group: ['@features/*'], message: 'Shared UI never imports features (02 §4).' }] },
      ],
    },
  },
  {
    // Specs and seed data tables are allowed to be long; function length still applies to logic.
    files: ['**/*.spec.ts', 'e2e/**/*.ts', 'src/mock-backend/seed/data/**/*.ts'],
    rules: { 'max-lines': 'off', 'max-lines-per-function': 'off', 'no-restricted-imports': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
