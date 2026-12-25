# NGO OS — mobile app (Expo)

React Native + TypeScript app built from the final design canvas
(https://claude.ai/artifact/DbaiBmqF83NXg82tMxDkQR).

## Run it on your phone (no Android Studio needed)

1. Install **Expo Go** from the Play Store / App Store.
2. On your PC (Node 20+), in this folder:
   ```cmd
   npm install
   copy env.example .env
   notepad .env
   ```
   Fill in `.env`:
   - `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: same values as `apps/web/.env.local`.
   - `EXPO_PUBLIC_API_URL`: **your PC's Wi-Fi IP**, not localhost, e.g. `http://192.168.1.20:4000`
     (find it with `ipconfig` → "IPv4 Address"). On a phone, `localhost` means the phone itself.
3. Start the API in another window (`pnpm --filter @ngo-os/api dev` from the repo root).
   If Windows Firewall asks, allow Node.js on **private networks**.
4. Start the app:
   ```cmd
   npx expo start
   ```
   Scan the QR code with Expo Go (Android) or the Camera app (iPhone). Phone and PC must be on the same Wi-Fi.
   If the phone can't connect, try `npx expo start --tunnel`.
5. Sign in with a demo account, e.g. `field@example.org`, `supervisor@example.org`,
   `manager@example.org`, `admin@example.org` (passwords were shared in chat; change them before any real use).

## Checks

```cmd
npm run typecheck   # TypeScript strict, 0 errors
npm test            # 56 tests: privacy checker, roles, layout, API client, every screen
```

## What is live and what is sample

| Area | Data |
|---|---|
| Sign-in, workspace, role-based Home | **Live** (Supabase Auth + `/v1/me/activate`) |
| Case lists and counts on every Home | **Live** (`GET /v1/cases`, scoped by role on the server) |
| Settings | **Live**, saved on the phone |
| Route, triage, programs, admin tasks, community feed, map services | **Sample**: marked "Sample data" in the app until each backend module ships (see `docs/BUILD_PLAN.md`) |

Sample data lives in one file, `src/data/sample.ts`, so each feature switches to a real API in one place.

## Structure

```
app/                 routes (expo-router): login, workspace, (tabs)/index|community|map|profile,
                     settings, activity, post/new, place/[id]
src/lib/             api client, config, roles, privacy checker, i18n, responsive breakpoints, supabase
src/state/           auth (session + workspace), settings (persisted), community store
src/features/        screens: auth, home (4 roles), community, map, profile, settings
src/ui/              design kit: Screen, TabBar (pill / tablet rail), cards, chips, buttons, icons
src/theme/           tokens (light mint + dark), ThemeProvider
__tests__/           unit + screen tests
```

## Built in

- **Responsive:** phones use a floating pill tab bar; ≥600 dp gets 2-column layouts; ≥840 dp (large tablets)
  gets a side rail and 3 columns. Content width is capped so lines stay readable.
- **Accessible:** every control has a role and label, touch targets ≥ 48 dp, text scales with the system
  font size (capped at 1.6×) and with the in-app "Larger text" setting, screen-reader friendly tab bar.
- **Privacy:** Community posts are blocked if they contain case codes, phone numbers, emails or ID numbers
  (checked in the screen and again in the store). Visit pins on the map are shown only to field workers.
- **Resilient networking:** 12 s timeouts, one automatic retry for reads, friendly error messages,
  pull-to-refresh, and the stored workspace is re-validated against the server on every launch.
- **Settings:** language (English, ಕನ್ನಡ, हिंदी), light/dark/system theme, larger text, notifications,
  Wi-Fi-only downloads, app lock, lock-screen privacy, sync, sign-out with confirmation.

## Before a store release

- Offline storage and sync (Sprint 7) and the intake form (Sprint 6) are not built yet; their buttons say so.
- Android builds outside Expo Go need a Google Maps API key in `app.json` (`android.config.googleMaps.apiKey`).
- App lock and notification toggles are saved preferences; enforcing them needs `expo-local-authentication`
  and push notifications, planned with the offline work.
- Build with EAS: `npx eas build --platform android` (needs a free Expo account).

## Installable APK (works on any network)

The app reads straight from Supabase when `EXPO_PUBLIC_API_URL` is empty (migration `0005_mobile_direct_reads.sql`),
so an installed APK needs no PC, no API window and no IP address. Builds run on Expo's free cloud service.

```cmd
cd apps\mobile
npm install
npx eas-cli@latest login
set EAS_NO_VCS=1
npx eas-cli@latest build -p android --profile preview
```

Answer **Yes** when it offers to create the project and an Android keystore. When the build finishes (about
10–20 minutes) it prints a link and a QR code: open it on the phone, download the `.apk` and install it
(allow "Install unknown apps" for your browser when Android asks).

Build profiles live in `eas.json`; only public values go there.

**Map on Android:** Google Maps needs a key in the built app. Without one the Map tab shows the services list
instead of a map (it never crashes). To enable it, create an Android-restricted Maps SDK key in Google Cloud and
build with `set GOOGLE_MAPS_ANDROID_KEY=your-key` before the build command (read by `app.config.js`).
