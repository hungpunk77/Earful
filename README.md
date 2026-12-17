# Earful

A modern, customizable **online and offline podcast player** for Web (PWA), Android, and iOS featuring country-aware discovery, thematic offline folders, a wall-clock accurate sleep timer, lockscreen & notification bar media controls, and OPML import/export.

---

## Key Features

- **Worldwide & Country-Aware Discovery:**
  - Browse top charts by category (*Featured, Technology, Science, Business, Culture, News, Health*) or search podcasts across Apple Podcasts.
  - Tap the **Globe** button next to the search bar to filter by **Worldwide** (default) or pick any supported country from an alphabetical list to prioritize channels from that region.
  - Add any podcast directly via custom RSS/Atom feed URL.
- **Offline Listening & Smart Folders:**
  - Download episodes locally (IndexedDB on Web/PWA and Capacitor storage on mobile) with an optional Wi-Fi-only safeguard.
  - Automatically organizes downloaded episodes into thematic folders (*Tech & Science, News & Society, Business & Finance, Culture & History, Health & Lifestyle*) or custom user folders.
- **Resume & Playback Queue:**
  - Automatic playback position tracking (*Continue Listening*) with per-episode or one-tap bulk removal.
  - Editable *Up Next* queue and one-tap folder playback.
- **Player & Background Controls:**
  - Adjustable playback speed (`0.5×–3.0×`) and skip intervals.
  - Wall-clock accurate **Sleep Timer** (minute countdown or *End of episode*) that stays accurate even while backgrounded or with the screen locked.
  - **Notification Bar & Lockscreen Controls** (`MediaSession` with position state & artwork for browsers/PWA + native Android `MediaPlaybackService` with `Notification.MediaStyle` and iOS `AVAudioSession`).
- **Multilingual UI (Auto-Detected):**
  - Automatically detects your device/browser language (**English**, **Hungarian**, or **German**, defaulting to **English**) with instant manual switching in **Settings**.
- **OPML Import & Export:**
  - Migrate subscriptions to and from AntennaPod, Pocket Casts, or Apple Podcasts using standard `.opml` files.
- **Customizable Appearance & PWA:**
  - Light, Dark, and AMOLED Black themes, 5 accent colors, percentage-based font scaling (`90%–150%` for browser accessibility including Firefox), and Comfortable/Compact density.
  - Installable as a Progressive Web App (PWA) on Android, iOS Safari, Chrome, Edge, Opera, and Firefox with in-app history back navigation.

---

## Automated Cloud Builds (GitHub Actions)

This repository includes two ready-to-run GitHub Actions workflows that build installable packages automatically on push or manual trigger from the **Actions** tab:

### 1. Android (`.apk`) — `Earful — Android (.apk)`
- **Workflow:** [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml)
- **Runner:** `ubuntu-latest`, Node.js 24, Temurin JDK 21, Android SDK 37
- **Output (`Artifacts → Earful-Android-APK`):**
  - **`earful.apk`** *(default `debug` mode)* — signed with a debug key and ready to install directly on Android devices.
  - **`release` mode (optional):** configure `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` in GitHub Secrets.

### 2. iOS (`.ipa`) — `Earful — iOS (.ipa)`
- **Workflow:** [`.github/workflows/ios-ipa.yml`](.github/workflows/ios-ipa.yml)
- **Runner:** `macos-latest` *(or select `macos-26`, `macos-15`, `macos-15-intel` on manual dispatch)*, Node.js 24, Xcode
- **Output (`Artifacts → Earful-iOS-IPA`):**
  - **`Earful-iOS-unsigned.ipa`** — built without requiring a paid Apple Developer membership; sideload onto iPhone/iPad using **Sideloadly**, **AltStore**, **SideStore**, or **TrollStore**.
  - **`signed` mode (optional):** configure `APPLE_CERTIFICATE_P12_BASE64`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_PROVISIONING_PROFILE_BASE64`, and `APPLE_TEAM_ID` in GitHub Secrets.

---

## Local Development & Running

### Prerequisites
- **Node.js 24+** (required by Capacitor 9 CLI) and **npm**

### Start Development Server
```bash
npm install
npm run dev
```
The app runs at `http://localhost:3000` (Express RSS/audio proxy + Vite dev middleware).

### Production Build & Start
```bash
npm run build
npm start
```

### Local Native Builds
- **Android `.apk`:** see [`SETUP_ANDROID_DEV.md`](SETUP_ANDROID_DEV.md) (`./build.sh`).
- **iOS `.ipa` (macOS required):** see [`SETUP_IOS_DEV.md`](SETUP_IOS_DEV.md) (`./build-ios.sh`).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **PWA & Offline Storage:** `vite-plugin-pwa` (Workbox), IndexedDB (`idb`)
- **Backend / Proxy:** Express (`server.ts`), `fast-xml-parser`
- **Native Mobile:** Capacitor 9 (`@capacitor/android`, `@capacitor/ios`, `CapacitorHttp`)

---

## Project Structure

```text
├── .github/workflows/       # GitHub Actions workflows (Android APK & iOS IPA)
├── public/                  # Static app icons, Apple touch icons, and PWA assets
├── scripts/                 # Icon generator & Android/iOS native Capacitor patchers
├── src/
│   ├── components/          # UI views (Discover, Library, Playlists, Player, Settings)
│   ├── hooks/               # PWA install prompt & online status hooks
│   ├── lib/                 # Podcast API client, countries, OPML, storage, theme, i18n (EN/DE/HU)
│   └── types/               # TypeScript interfaces & default settings
├── server.ts                # Express API server, RSS parser, and HTTP Range audio proxy
├── capacitor.config.ts      # Capacitor native configuration (hu.earful.podcast)
├── build.sh / build-ios.sh  # Local Android APK & iOS IPA build scripts
├── SETUP_ANDROID_DEV.md     # Detailed Android build documentation
└── SETUP_IOS_DEV.md         # Detailed iOS & GitHub Actions IPA guide
```
