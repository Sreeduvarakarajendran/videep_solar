# Videep Solar — Cross-Platform Version Management & Release Process

## 1. Semantic Versioning & Platform Version Alignment

- **Web & Windows Desktop (`package.json`):** Semantic versioning `MAJOR.MINOR.PATCH` (currently `1.0.0`).
- **Android Mobile (`mobile-app/app.json`):**
  - `expo.version`: Semantic version `MAJOR.MINOR.PATCH` (currently `1.0.0`).
  - `expo.android.versionCode`: Strictly increasing integer for every Play Console `.aab` upload (currently `4`).
  - `expo.runtimeVersion`: `{ "policy": "appVersion" }` — ensures Expo EAS OTA updates only apply to binaries with matching native `version`.

## 2. Platform Update Mechanisms

| Platform | Mechanism | Trigger | When Full Binary / Re-install Needed |
| :--- | :--- | :--- | :--- |
| **Web** | Firebase Hosting (`firebase.json`) | Browser refresh (`no-cache` on `index.html`, `immutable` on hashed JS/CSS) | Never |
| **Windows Desktop** | `electron-updater` via GitHub Releases (`electron-builder.json`) | Automatic check 5s after launch + `UpdateNotificationBanner` | Never for normal updates; installer preserves `userData` (`deleteAppDataOnUninstall: false`) |
| **Android Mobile (JS/Assets)** | Expo EAS Update (`production` channel, `updateService.ts`) | Automatic background check 3s after launch + safe restart prompt | Only when `expo.version` / native modules change |
| **Android Mobile (Native)** | EAS Build (`production` AAB) + Google Play Console | Increment `versionCode` -> `eas build --platform android --profile production` | Required for SDK upgrades, permissions, `app.json` native config |

## 3. GitHub Actions Automation (`.github/workflows/`)

- **`web-deploy.yml`:** Typechecks, builds `npm run build:web`, deploys to Firebase Hosting (`videep-solar`) on push to `main`.
- **`desktop-release.yml`:** Builds Windows NSIS & portable installers + `latest.yml` auto-update manifest on `v*` tag push.
- **`mobile-ota.yml`:** Runs mobile typecheck + test suite, then publishes EAS OTA update to `production` channel.
- **`mobile-native.yml`:** Builds signed Android `.aab` via EAS when native changes are pushed or dispatched.

## 4. Release Checklist
1. Run `npx tsc --noEmit` and `npm test` (Desktop/Web) and `cd mobile-app && npm run typecheck && npm test` (Mobile).
2. Update `version` (and `android.versionCode` if Android native binary changes).
3. Record release notes, version, build ID, and date before tagging or dispatching workflows.
