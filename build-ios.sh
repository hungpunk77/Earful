#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Earful — iOS IPA Fordító Szkript (Capacitor + Xcodebuild, macOS szükséges)
# Használat:
#   ./build-ios.sh            -> Aláíratlan IPA (Sideloadly/AltStore/SideStore): output/earful-unsigned.ipa
#   ./build-ios.sh signed     -> Aláírt IPA (ExportOptions.plist alapján):      output/earful-release.ipa
# ==============================================================================

BUILD_TYPE="${1:-unsigned}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTPUT_DIR="${ROOT_DIR}/output"
BUILD_DIR="${ROOT_DIR}/ios/App/build"

echo "============================================================"
echo "  Earful — iOS IPA Build (${BUILD_TYPE})"
echo "============================================================"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "HIBA: Az iOS .ipa fordításához macOS és Xcode szükséges."
  echo "Tipp: Használd a mellékelt .github/workflows/ios-ipa.yml GitHub Actions munkafolyamatot!"
  exit 1
fi

command -v node >/dev/null 2>&1 || { echo "HIBA: A Node.js nincs telepítve (min. v18 szükséges)."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "HIBA: Az npm nincs telepítve."; exit 1; }
command -v xcodebuild >/dev/null 2>&1 || { echo "HIBA: Az Xcode / xcodebuild nincs telepítve."; exit 1; }

echo "[1/6] Környezet ellenőrizve ($(xcodebuild -version | head -n 1))"

cd "${ROOT_DIR}"
if [[ ! -d "node_modules" ]]; then
  echo "[2/6] npm függőségek telepítése..."
  npm install --no-audit --no-fund || npm install --no-audit --no-fund --legacy-peer-deps
else
  echo "[2/6] node_modules már létezik, ikonok ellenőrzése..."
fi
node scripts/generate-icons.mjs

echo "[3/6] Vite produkciós build futtatása..."
npm run build

if [[ ! -d "${ROOT_DIR}/ios" ]]; then
  echo "[4/6] iOS platform inicializálása (npx cap add ios)..."
  npx cap add ios
fi

echo "[4/6] Capacitor szinkronizálás iOS-szel..."
npx cap sync ios

echo "[5/6] iOS háttér-lejátszás, Info.plist, Swift plugin és ikon beállítása..."
node scripts/configure-ios-native.mjs

mkdir -p "${OUTPUT_DIR}" "${BUILD_DIR}"
ARCHIVE_PATH="${BUILD_DIR}/Earful.xcarchive"
rm -rf "${ARCHIVE_PATH}"

if [[ "${BUILD_TYPE}" == "signed" ]]; then
  EXPORT_PLIST="${ROOT_DIR}/ios/ExportOptions.plist"
  if [[ ! -f "${EXPORT_PLIST}" ]]; then
    echo "HIBA: Hiányzik az ios/ExportOptions.plist az aláírt exportáláshoz."
    exit 1
  fi

  echo "[6/6] Aláírt Xcode archive + IPA exportálás..."
  xcodebuild \
    -project "${ROOT_DIR}/ios/App/App.xcodeproj" \
    -scheme App \
    -configuration Release \
    -sdk iphoneos \
    -destination "generic/platform=iOS" \
    archive \
    -archivePath "${ARCHIVE_PATH}"

  EXPORT_DIR="${BUILD_DIR}/export"
  rm -rf "${EXPORT_DIR}"
  xcodebuild -exportArchive \
    -archivePath "${ARCHIVE_PATH}" \
    -exportPath "${EXPORT_DIR}" \
    -exportOptionsPlist "${EXPORT_PLIST}"

  IPA_FOUND="$(find "${EXPORT_DIR}" -maxdepth 1 -name '*.ipa' | head -n 1)"
  if [[ -z "${IPA_FOUND}" ]]; then
    echo "HIBA: Nem jött létre .ipa fájl az export mappában."
    exit 1
  fi
  cp -f "${IPA_FOUND}" "${OUTPUT_DIR}/earful-release.ipa"
  echo "SIKERES BUILD: ${OUTPUT_DIR}/earful-release.ipa"
else
  echo "[6/6] Aláíratlan Xcode archive + IPA csomagolás..."
  xcodebuild \
    -project "${ROOT_DIR}/ios/App/App.xcodeproj" \
    -scheme App \
    -configuration Release \
    -sdk iphoneos \
    -destination "generic/platform=iOS" \
    archive \
    -archivePath "${ARCHIVE_PATH}" \
    CODE_SIGN_IDENTITY="" \
    CODE_SIGNING_REQUIRED=NO \
    CODE_SIGNING_ALLOWED=NO \
    DEVELOPMENT_TEAM=""

  APP_BUNDLE="${ARCHIVE_PATH}/Products/Applications/App.app"
  if [[ ! -d "${APP_BUNDLE}" ]]; then
    echo "HIBA: A build lefutott, de az App.app nem található: ${APP_BUNDLE}"
    exit 1
  fi

  PAYLOAD_WORK="${BUILD_DIR}/payload_tmp"
  rm -rf "${PAYLOAD_WORK}"
  mkdir -p "${PAYLOAD_WORK}/Payload"
  cp -R "${APP_BUNDLE}" "${PAYLOAD_WORK}/Payload/"
  rm -f "${OUTPUT_DIR}/earful-unsigned.ipa"
  (cd "${PAYLOAD_WORK}" && zip -qry "${OUTPUT_DIR}/earful-unsigned.ipa" Payload)
  rm -rf "${PAYLOAD_WORK}"

  echo "============================================================"
  echo "  SIKERES BUILD!"
  echo "  IPA fájl helye: ${OUTPUT_DIR}/earful-unsigned.ipa"
  echo "  Telepítés iPhone-ra: AltStore / SideStore / Sideloadly / TrollStore"
  echo "============================================================"
fi
