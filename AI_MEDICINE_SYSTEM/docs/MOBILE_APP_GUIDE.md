# Mobile App (Android) Build Guide

This project can be packaged as an Android app using Capacitor (a native wrapper around your `frontend/public/` web UI).

## What You Get

- A deployable Android app (APK/AAB) that runs the same UI from `frontend/public/`.
- Daily **system notifications** for reminders (lock-screen capable) via Capacitor Local Notifications.
- The app still needs your backend APIs (`/api/reminders`, `/api/search`, etc.) running on a reachable server.

## 1) Prerequisites (Windows)

- Node.js + npm
- Android Studio (includes Android SDK, platform tools)
- JDK (Android Studio usually includes one)

## 2) Install Dependencies

From the project folder:

```powershell
cd c:\Users\DELL\Desktop\ai-medicine-sysytem
npm install
```

## 3) Set The API Server URL For Mobile

The Android app loads local files (`capacitor://localhost`), so it cannot call `/api/...` unless you point it to a real server.

Edit:

- `c:\Users\DELL\Desktop\ai-medicine-sysytem\frontend/public\\app-config.js`

By default (Capacitor Android), it uses `http://10.0.2.2:3000` (Android emulator -> your PC).

To override for a real phone or production, set localStorage key `apiBaseUrl` inside the app, or change the value in `frontend/public/app-config.js`.

Examples:

- Android emulator to a server running on your PC: `http://10.0.2.2:3000`
- Real Android phone (same Wi-Fi as your PC): `http://192.168.1.20:3000`
- Production (recommended): `https://your-domain.com`

If you use the â€œreal phone on Wi-Fiâ€ option, allow port `3000` through Windows Firewall.

## 4) Create The Android Project

```powershell
npm run cap:add:android
npm run cap:sync
```

This creates an `android/` folder.

## 5) Open In Android Studio

```powershell
npm run cap:open:android
```

## 6) Build A Release APK/AAB

In Android Studio:

- `Build` -> `Build Bundle(s) / APK(s)` -> `Build APK(s)`
- Or `Build` -> `Generate Signed Bundle / APK...` for Play Store deployment

## Notes About â€œAlarm When Phone Is Lockedâ€

- The app uses **system notifications** for reminders on Android (works on lock screen).
- Exact â€œalarm clockâ€ behavior (guaranteed exact timing + custom sound) may require additional native work and Android permissions (e.g. `SCHEDULE_EXACT_ALARM`) depending on your Android version and device power settings.

