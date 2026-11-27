import type { CapacitorConfig } from '@capacitor/cli';

/** Capacitor 8 (A-21). The Android app wraps the same Angular build (02 §10). */
const config: CapacitorConfig = {
  appId: 'org.jubicare.mmu',
  appName: 'Jubicare',
  webDir: 'dist/jubicare-web/browser',
  android: { allowMixedContent: false },
};

export default config;
