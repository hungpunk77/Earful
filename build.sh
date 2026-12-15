#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Earful — Android APK Fordító Szkript (Capacitor + Gradle)
# Használat:
#   ./build.sh           -> Telepíthető APK készítése (output/earful.apk)
#   ./build.sh release   -> Release APK készítése (output/earful-release.apk)
# ==============================================================================

BUILD_TYPE="${1:-standard}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTPUT_DIR="${ROOT_DIR}/output"

echo "============================================================"
echo "  Earful — Android APK Build (${BUILD_TYPE})"
echo "============================================================"

# 1. Előfeltételek ellenőrzése
command -v node >/dev/null 2>&1 || { echo "HIBA: A Node.js nincs telepítve (min. v18 szükséges)."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "HIBA: Az npm nincs telepítve."; exit 1; }
command -v java >/dev/null 2>&1 || { echo "HIBA: A Java JDK (17+) nincs telepítve vagy nincs a PATH-ban."; exit 1; }

if [[ -z "${ANDROID_HOME:-}" && -z "${ANDROID_SDK_ROOT:-}" ]]; then
  if [[ -d "${HOME}/Android/Sdk" ]]; then
    export ANDROID_HOME="${HOME}/Android/Sdk"
  elif [[ -d "${HOME}/Library/Android/sdk" ]]; then
    export ANDROID_HOME="${HOME}/Library/Android/sdk"
  else
    echo "HIBA: Az ANDROID_HOME környezeti változó nincs beállítva."
    echo "Lásd a SETUP_ANDROID_DEV.md fájlt az Android SDK beállításához."
    exit 1
  fi
fi

export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME}}"
echo "[1/6] Környezet ellenőrizve (ANDROID_HOME=${ANDROID_HOME})"

# 2. Függőségek telepítése és ikonok generálása
cd "${ROOT_DIR}"
if [[ ! -d "node_modules" ]]; then
  echo "[2/6] npm függőségek telepítése..."
  npm install --no-audit --no-fund || npm install --no-audit --no-fund --legacy-peer-deps
else
  echo "[2/6] node_modules már létezik, ikonok ellenőrzése..."
fi
node scripts/generate-icons.mjs

# 3. Webes alkalmazás buildelése
echo "[3/6] Vite produkciós build futtatása..."
npm run build

# 4. Capacitor Android platform inicializálása és szinkronizálása
if [[ ! -d "${ROOT_DIR}/android" ]]; then
  echo "[4/6] Android platform inicializálása (npx cap add android)..."
  npx cap add android
fi

echo "[4/6] Capacitor szinkronizálás Androiddal..."
npx cap sync android

# 5. Android launcher ikonok, adaptív ikonok és natív szolgáltatások beállítása
echo "[5/6] Android adaptív ikonok és háttér-lejátszási jogosultságok frissítése..."
node scripts/configure-android-native.mjs

# 6. Gradle APK fordítás
echo "[6/6] Gradle APK fordítás indítása (${BUILD_TYPE})..."
cd "${ROOT_DIR}/android"
chmod +x ./gradlew

mkdir -p "${OUTPUT_DIR}"

if [[ "${BUILD_TYPE}" == "release" ]]; then
  ./gradlew assembleRelease
  APK_SRC="${ROOT_DIR}/android/app/build/outputs/apk/release/app-release-unsigned.apk"
  if [[ -f "${ROOT_DIR}/android/app/build/outputs/apk/release/app-release.apk" ]]; then
    APK_SRC="${ROOT_DIR}/android/app/build/outputs/apk/release/app-release.apk"
  fi
  APK_DEST="${OUTPUT_DIR}/earful-release.apk"
else
  ./gradlew assembleDebug
  APK_SRC="${ROOT_DIR}/android/app/build/outputs/apk/debug/app-debug.apk"
  APK_DEST="${OUTPUT_DIR}/earful.apk"
fi

if [[ -f "${APK_SRC}" ]]; then
  cp -f "${APK_SRC}" "${APK_DEST}"
  echo "============================================================"
  echo "  SIKERES BUILD!"
  echo "  APK fájl helye: ${APK_DEST}"
  echo "  Telepítés telefonra (USB Debugging): adb install -r \"${APK_DEST}\""
  echo "============================================================"
else
  echo "HIBA: A Gradle lefutott, de a várt APK nem található itt: ${APK_SRC}"
  exit 1
fi
