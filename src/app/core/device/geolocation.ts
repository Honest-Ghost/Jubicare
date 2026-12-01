/**
 * One-shot GPS fix for tagging check-ins. Uses the standard Geolocation API, which also works
 * inside the Capacitor Android WebView once the app declares ACCESS_COARSE/FINE_LOCATION
 * (docs/MOBILE_BUILD.md). Never throws: a denied permission, no fix or a timeout resolves to null.
 */
export interface GeoFix {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyM: number;
}

export type GeoResult =
  | { readonly ok: true; readonly fix: GeoFix }
  | { readonly ok: false; readonly reason: 'unsupported' | 'denied' | 'unavailable' };

export function getCurrentFix(timeoutMs = 15000): Promise<GeoResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return Promise.resolve({ ok: false, reason: 'unsupported' });
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          ok: true,
          fix: {
            latitude: Math.round(p.coords.latitude * 1e6) / 1e6,
            longitude: Math.round(p.coords.longitude * 1e6) / 1e6,
            accuracyM: Math.round(p.coords.accuracy),
          },
        }),
      (e) =>
        resolve({ ok: false, reason: e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 },
    );
  });
}
