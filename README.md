# Earful

Modern, testreszabható **online és offline podcast lejátszó** Androidra, iOS-re és webre (PWA), tematikus mappákkal, elalvási időzítővel és OPML támogatással.

---

## Főbb funkciók

- **Felfedezés és keresés:** Magyar és nemzetközi podcastok kategóriák szerint, gyors keresővel és közvetlen RSS-hivatkozás hozzáadásával.
- **Offline hallgatás:** Epizódok letöltése a készülékre (IndexedDB / natív tárhely), automatikus Wi-Fi-only letöltési opcióval.
- **Tematikus és saját mappák:** Letöltött adások automatikus kategorizálása (*Tech, Hírek, Üzlet, Tudomány, Kultúra, Életmód*) vagy egyéni mappákba rendezése.
- **Folytatás és lejátszási sor:** Félbehagyott epizódok követése (egyenkénti és egygombos tömeges törléssel), valamint testreszabható lejátszási sor.
- **Kényelmi lejátszófunkciók:**
  - Állítható lejátszási sebesség és ugrási időköz
  - Elalvási időzítő (percalapú visszaszámláló vagy *Epizód vége*, lezárt képernyőn is pontos időméréssel)
  - Zárképernyős és Bluetooth/fülhallgatós vezérlés (`MediaSession` + natív háttérszolgáltatás)
- **OPML import / export:** Feliratkozások mentése és betöltése szabványos `.opml` fájlból.
- **Testreszabható megjelenés:** Világos, Sötét és AMOLED téma, 5 választható akcentusszín, százalékos betűméret-skálázás (`90%–150%`), magyar / angol / német felület.
- **PWA támogatás:** Böngészőből közvetlenül telepíthető mobilon és asztali gépen, alkalmazáson belüli visszalépés-kezeléssel.

---

## Automatikus fordítás GitHub Actions segítségével

A repó két kész GitHub Actions munkafolyamatot tartalmaz, amelyek push esetén (vagy az **Actions** fülön kézzel indítva) automatikusan lefordítják a telepítőfájlokat:

### 1. Android (`.apk`) — `Earful — Android (.apk)`
- Fájl: [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml)
- Környezet: `ubuntu-latest`, Node.js 24, Temurin JDK 21, Android SDK 37
- Kimenet (**Artifacts → `Earful-Android-APK`**):
  - **`earful.apk`** *(alapértelmezett `debug` mód)* — fejlesztői kulccsal aláírt, letöltés után azonnal telepíthető Android telefonra.
  - **`release` mód:** opcionális saját kulccsal (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` GitHub Secrets) aláírva.

### 2. iOS (`.ipa`) — `Earful — iOS (.ipa)`
- Fájl: [`.github/workflows/ios-ipa.yml`](.github/workflows/ios-ipa.yml)
- Környezet: `macos-latest` *(kézi indításnál választható `macos-26`, `macos-15`, `macos-15-intel` is)*, Node.js 24, Xcode
- Kimenet (**Artifacts → `Earful-iOS-IPA`**):
  - **`Earful-iOS-unsigned.ipa`** — Apple Developer előfizetés nélkül készül; iPhone-ra **Sideloadly**, **AltStore**, **SideStore** vagy **TrollStore** segítségével telepíthető.
  - **`signed` mód (opcionális):** fizetős Apple Developer fiók esetén a `APPLE_CERTIFICATE_P12_BASE64`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_PROVISIONING_PROFILE_BASE64`, `APPLE_TEAM_ID` GitHub Secrets beállításával.

---

## Helyi fejlesztés és futtatás

### Követelmények
- **Node.js 24+** (a Capacitor 9 CLI miatt) és **npm**

### Webes alkalmazás indítása (fejlesztői mód)
```bash
npm install
npm run dev
```
Az alkalmazás a `http://localhost:3000` címen érhető el (Express RSS/audio proxy + Vite).

### Production build és indítás
```bash
npm run build
npm start
```

### Helyi natív build szkriptek
- **Android `.apk` helyi fordítása:** lásd a [`SETUP_ANDROID_DEV.md`](SETUP_ANDROID_DEV.md) útmutatót (`./build.sh`).
- **iOS `.ipa` helyi fordítása (macOS-en):** lásd a [`SETUP_IOS_DEV.md`](SETUP_IOS_DEV.md) útmutatót (`./build-ios.sh`).

---

## Technológiai stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **PWA & Offline tárolás:** `vite-plugin-pwa` (Workbox), IndexedDB (`idb`)
- **Backend / Proxy:** Express (`server.ts`), `fast-xml-parser`
- **Natív mobil csomagolás:** Capacitor 9 (`@capacitor/android`, `@capacitor/ios`, `CapacitorHttp`)

---

## Projektstruktúra

```text
├── .github/workflows/       # GitHub Actions (Android APK & iOS IPA)
├── public/                  # Statikus ikonok és manifest erőforrások
├── scripts/                 # Ikon-generátor és natív Android/iOS konfiguráló szkriptek
├── src/
│   ├── components/          # UI nézetek (Felfedezés, Könyvtár, Lejátszó, Beállítások...)
│   ├── hooks/               # PWA telepítés, online állapot hookok
│   ├── lib/                 # RSS/API kliens, OPML, tárolás, témák, többnyelvűség (HU/EN/DE)
│   └── types/               # TypeScript típusdefiníciók
├── server.ts                # Express API, RSS feldolgozó és audio proxy
├── capacitor.config.ts      # Capacitor natív konfiguráció (hu.earful.podcast)
├── build.sh / build-ios.sh  # Helyi APK és IPA fordító szkriptek
├── SETUP_ANDROID_DEV.md     # Részletes Android fejlesztői leírás
└── SETUP_IOS_DEV.md         # Részletes iOS és GitHub Actions leírás
```
