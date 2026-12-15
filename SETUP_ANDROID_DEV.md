# Earful — Android Fejlesztői Környezet Beállítási Útmutató

Ez a dokumentáció lépésről lépésre bemutatja, hogyan állítsd be a fejlesztői környezetet az **Earful** forráskódjának futtatásához, testreszabásához és a natív Android `.apk` fájl elkészítéséhez a mellékelt `build.sh` szkript segítségével.

---

## 1. Szükséges szoftverek és verziók

| Komponens | Ajánlott verzió | Megjegyzés |
| :--- | :--- | :--- |
| **Node.js & npm** | Node.js `20 LTS` vagy `22+` | Frontend build és Capacitor CLI futtatásához |
| **Java Development Kit (JDK)** | OpenJDK `17` vagy `21` | Az Android Gradle Plugin kötelezően igényli |
| **Android Studio / SDK** | Android SDK Platform `34` (Android 14) | Build Tools `34.0.0`, Platform Tools (`adb`) |
| **Git** | Legfrissebb | Verziókezeléshez |

---

## 2. Java JDK és Android SDK telepítése

### A) Linux (Ubuntu / Debian)
```bash
sudo apt update
sudo apt install -y openjdk-17-jdk unzip curl
```

### B) macOS (Homebrew)
```bash
brew install openjdk@17
sudo ln -sfn /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk
```

### C) Android SDK (Android Studio vagy parancssori eszközök)
1. Töltsd le és telepítsd az [Android Studio](https://developer.android.com/studio) programot (vagy csak az Android Command Line Tools csomagot).
2. Az Android Studio **SDK Manager** menüjében telepítsd az alábbiakat:
   - **Android SDK Platform 34**
   - **Android SDK Build-Tools 34.0.0**
   - **Android SDK Platform-Tools** (`adb`)

Alternatívaként parancssorból (`sdkmanager`):
```bash
sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"
```

---

## 3. Környezeti változók beállítása

Add hozzá a következő sorokat a `~/.bashrc`, `~/.zshrc` (vagy Windows WSL2 esetén `~/.profile`) fájlhoz:

**Linux példa:**
```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools"
```

**macOS példa:**
```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools"
```

Ezután töltsd újra a terminált (`source ~/.bashrc` vagy `source ~/.zshrc`), majd ellenőrizd:
```bash
node -v
java -version
adb version
```

---

## 4. Helyi fejlesztés és tesztelés

1. **Függőségek telepítése:**
   ```bash
   npm install
   ```

2. **Alkalmazás ikonok generálása:**
   ```bash
   node scripts/generate-icons.mjs
   ```

3. **Fejlesztői szerver indítása (Express API proxy + Vite):**
   ```bash
   npm run dev
   ```
   Az alkalmazás elérhető a `http://localhost:3000` címen.

---

## 5. Android APK készítése a `build.sh` szkripttel

1. Adj futtatási jogot a szkriptnek:
   ```bash
   chmod +x build.sh
   ```

2. **Telepíthető APK fordítása** (közvetlen telefonos használathoz):
   ```bash
   ./build.sh
   ```
   A kész fájl az `output/earful.apk` útvonalon jön létre.

3. **Release APK fordítása** (publikáláshoz):
   ```bash
   ./build.sh release
   ```
   A kész fájl az `output/earful-release.apk` útvonalon jelenik meg.

---

## 6. Release APK aláírása (Google Play vagy saját terjesztés)

A `release` APK-t a telepítéshez digitálisan alá kell írni egy saját kulccsal (`keystore`):

```bash
# 1. Keystore létrehozása (egyszeri lépés)
keytool -genkey -v -keystore earful-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias earful

# 2. APK igazítása és aláírása az Android Build-Tools segítségével
"$ANDROID_HOME/build-tools/34.0.0/zipalign" -v -p 4 output/earful-release.apk output/earful-aligned.apk
"$ANDROID_HOME/build-tools/34.0.0/apksigner" sign --ks earful-release.jks --out output/earful-signed.apk output/earful-aligned.apk
```

---

## 7. Telepítés Android telefonra

Kapcsold be a telefonon a **Fejlesztői beállítások -> USB hibakeresés** opciót, csatlakoztasd USB-n, majd futtasd:
```bash
adb install -r output/earful.apk
```

---

## 8. Önálló működés Android APK-ban (`CapacitorHttp`)

A telefonra fordított APK **teljesen önállóan**, külső backend szerver nélkül is képes podcastokat keresni, RSS csatornákat beolvasni és epizódokat offline letölteni a beépített `CapacitorHttp` natív hálózati rétegen keresztül.

---

## 9. Gyakori hibák és megoldásuk

- **„SDK location not found”**: Ellenőrizd az `ANDROID_HOME` változót, vagy hozz létre egy `android/local.properties` fájlt az alábbi tartalommal: `sdk.dir=/utvonal/az/Android/Sdk`-hoz.
- **„Unsupported class file major version”**: A Gradle verziója nem kompatibilis a túl új vagy túl régi Java verzióval. Használj pontosan **OpenJDK 17**-et.
- **Ikon nem frissül az APK-ban**: Futtasd újra a `node scripts/generate-icons.mjs` parancsot, majd `./build.sh` előtt töröld az `android/app/build` mappát.
