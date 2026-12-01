# MOBILE BUILD (Android, Capacitor 8)

The Android app is the same Angular build in a WebView (02 §10). Capacitor is configured; an APK is optional for the prototype.

## Requirements
- Node ≥ 22, pnpm, Android Studio (current stable) with Android SDK Platform 36; JDK as bundled with Android Studio.
- Capacitor 8 defaults (from `@capacitor/android`): `compileSdk 36`, `targetSdk 36`, `minSdk 24`.

## First time
```bash
pnpm i
npx cap add android        # creates /android (git-ignored in the prototype)
pnpm cap:sync              # builds the mock-enabled bundle + copies it into android/
npx cap open android       # build / run from Android Studio
```
`pnpm cap:sync` uses the `production-mock` configuration so the APK demos without a server. When the PHP API exists, change it to `ng build` (production: mock compiled out) and set `apiBaseUrl` in `environment.prod.ts` to the HTTPS API URL.

## Native behaviours
| Need | Prototype | Native follow-up |
|---|---|---|
| Camera / gallery | `<input type="file" accept="image/*" capture>` (works in the WebView) | optional `@capacitor/camera` |
| QR scan | `BarcodeDetector` + camera, manual entry fallback | ML Kit barcode plugin |
| Bluetooth devices | `MockDeviceBridge` (simulated readings) | implement `BleDeviceBridge` with a BLE plugin; select via `environment.deviceBridge = 'ble'` |
| Offline lookup | IndexedDB snapshot via Download Master Data | same |
| Back button | Angular router history | `@capacitor/app` backButton listener |

## API from the app
Capacitor serves the app from `https://localhost`; add it (and `capacitor://localhost` for iOS) to the API's CORS allow-list. The refresh cookie must be `Secure; SameSite=Strict` on the API domain — or switch the mobile build to a token-in-secure-storage strategy (decision for the PHP phase).

## Camera and location permissions (My Attendance check-in)

The check-in takes a selfie through `<input type="file" accept="image/*" capture="user">`. It also tags the GPS position with the standard Geolocation API (`src/app/core/device/geolocation.ts`). Both work inside the Capacitor Android WebView once the generated `android/app/src/main/AndroidManifest.xml` declares:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-feature android:name="android.hardware.location.gps" android:required="false" />
```

Capacitor's bridge shows Android's runtime prompt the first time. If the person denies location, the check-in still saves without a GPS tag, and the screen explains how to turn it on.
