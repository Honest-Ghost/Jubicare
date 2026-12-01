# MOBILE BUILD (Android, Capacitor 8)

The Android app is the same Angular build in a WebView (02 §10). Capacitor is configured; an APK is optional for the prototype.

## Requirements
- Node ≥ 22, pnpm.
- JDK 21 (Temurin) and the Android SDK (Platform 36, Build-Tools 36, platform-tools). Android Studio is optional: the command-line tools are enough. Set `JAVA_HOME` and `ANDROID_HOME`.
- Capacitor 8 defaults (from `@capacitor/android`): `compileSdk 36`, `targetSdk 36`, `minSdk 24`.

## Build a debug APK
```bash
pnpm i
pnpm cap:sync                              # production build (real API, mock compiled out) → android/
cd android && ./gradlew assembleDebug      # Windows: gradlew.bat assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```
The APK talks to `apiBaseUrl` in `src/environments/environment.prod.ts`, so set it to the hosted HTTPS API **before** `pnpm cap:sync`, and rebuild the APK whenever it changes. `pnpm cap:sync:demo` builds the old self-contained demo (in-app mock backend, synthetic data, no server).

## Native behaviours
| Need | Prototype | Native follow-up |
|---|---|---|
| Camera / gallery | `<input type="file" accept="image/*" capture>` (works in the WebView) | optional `@capacitor/camera` |
| QR scan | `BarcodeDetector` + camera, manual entry fallback | ML Kit barcode plugin |
| Bluetooth devices | Production builds use `BleDeviceBridge` (not implemented yet, so Bluetooth stays "not connected" and vitals are typed). Dev/demo builds use `MockDeviceBridge` (simulated readings) | implement `BleDeviceBridge` with a BLE plugin |
| Offline lookup | IndexedDB snapshot via Download Master Data | same |
| Back button | Angular router history | `@capacitor/app` backButton listener |

## API from the app
Capacitor serves the app from `https://localhost`; add it (and `capacitor://localhost` for iOS) to the API's CORS allow-list. The refresh cookie must be `Secure; SameSite=Strict` on the API domain — or switch the mobile build to a token-in-secure-storage strategy (decision for the PHP phase).

## Camera, microphone and location (already in the Android project)

`android/` is committed. `android/app/src/main/AndroidManifest.xml` already declares the permissions below, so `npx cap sync android` keeps them:

| Permission | Used by |
|---|---|
| `CAMERA` | Selfie on My Attendance; activity, attendance and prescription photos (`<input type="file" capture>`) |
| `RECORD_AUDIO` | Voice input on Patient Remarks (`@capacitor-community/speech-recognition`, Android SpeechRecognizer) |
| `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` | GPS tag on the check-in (WebView Geolocation API, `src/app/core/device/geolocation.ts`) |

None of the hardware is marked required, and the `<queries>` block lists the camera and speech services for Android 11+. Android asks for each permission the first time it is used. If someone says no, the app keeps working:
- No location: the check-in still saves, without a GPS tag.
- No microphone: the mic shows "Allow microphone access".
- No camera: the gallery can be used instead.

Voice input needs Google's speech service on the phone (standard on most Android phones). It supports English (India) and Hindi, with a toggle next to the mic. In a desktop browser, voice uses the Web Speech API (Chrome or Edge). Firefox has none, so the mic is hidden there.

The speech plugin is pinned to 7.0.1, which works with Capacitor 8 (it uses Java 21 and reads the SDK versions from `variables.gradle`). A v8 release came out on 2026-12-01. Upgrade to it once it has been out for a couple of weeks.
