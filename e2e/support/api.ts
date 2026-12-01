// The throwaway Laravel API that the e2e journeys run against (playwright.config.ts starts it).
// Every setting is forced here so a run can never touch the database that .env points at.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

export const API_PORT = 8001;
export const WEB_PORT = 4300;
/** Answer the API accepts for every captcha when APP_ENV=testing (CAPTCHA_TEST_ANSWER). */
export const CAPTCHA_ANSWER = 'TEST';

export const API_DIR = resolve(process.env['JUBICARE_API_DIR'] ?? '../Jubicare Backend');
export const PHP = process.env['PHP_BIN'] ?? 'php';

export const API_ENV = {
  ...process.env,
  APP_ENV: 'testing',
  APP_DEBUG: 'false',
  CAPTCHA_TEST_ANSWER: CAPTCHA_ANSWER,
  DB_CONNECTION: 'mysql',
  DB_HOST: process.env['E2E_DB_HOST'] ?? '127.0.0.1',
  DB_PORT: process.env['E2E_DB_PORT'] ?? '3306',
  DB_DATABASE: 'jubicare_e2e',
  DB_USERNAME: process.env['E2E_DB_USER'] ?? 'root',
  DB_PASSWORD: process.env['E2E_DB_PASSWORD'] ?? '',
  MYSQL_ATTR_SSL_CA: '',
  CACHE_STORE: 'file',
  SESSION_DRIVER: 'array',
  UPLOADS_DISK: 'local',
  CORS_ALLOWED_ORIGINS: `http://localhost:${WEB_PORT}`,
  REFRESH_COOKIE_SAMESITE: 'Strict',
  REFRESH_COOKIE_SECURE: 'false',
  REFRESH_COOKIE_DOMAIN: '',
  NATIONAL_ID_KEY: '6a756269636172656a756269636172656a756269636172656a75626963617265',
};

const artisan = (...args: string[]) =>
  execFileSync(PHP, ['artisan', ...args], { cwd: API_DIR, env: API_ENV, stdio: 'inherit' });

/** Creates jubicare_e2e if needed, then rebuilds it from the migrations + demo seed. */
export function resetDatabase(): void {
  const pdo = `new PDO('mysql:host=${API_ENV.DB_HOST};port=${API_ENV.DB_PORT}', '${API_ENV.DB_USERNAME}', '${API_ENV.DB_PASSWORD}')`;
  execFileSync(PHP, ['-r', `(${pdo})->exec('CREATE DATABASE IF NOT EXISTS jubicare_e2e');`], { env: API_ENV });
  artisan('migrate:fresh', '--seed', '--force');
}
