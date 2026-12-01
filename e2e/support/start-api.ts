// playwright.config.ts webServer: fresh jubicare_e2e database, then the API on port 8001.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { API_DIR, API_ENV, API_PORT, PHP, resetDatabase } from './api';

resetDatabase();
const server = spawn(
  PHP,
  // Laravel's dev router resolves files from the working directory, so it must run inside public/.
  ['-S', `localhost:${API_PORT}`, '../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'],
  { cwd: join(API_DIR, 'public'), env: API_ENV, stdio: 'inherit' },
);
const stop = (): void => {
  server.kill();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('exit', stop);
