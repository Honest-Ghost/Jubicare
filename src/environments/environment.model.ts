/** Shape of every environment file. Read only through `AppConfig` (APP_CONFIG token). */
export interface Environment {
  readonly production: boolean;
  /** Base URL of the Laravel API, e.g. `https://api.example.com/api/v1` or `/api/v1` behind a proxy. */
  readonly apiBaseUrl: string;
}
