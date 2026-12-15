# Earful — iOS (.ipa) Build és GitHub Actions Útmutató

Az **Earful** iOS verziója natív Capacitor (Swift + SwiftUI + `AVAudioSession`) csomagolással működik: háttérben és lezárt képernyő mellett is lejátssza a podcastokat, támogatja a Lock Screen / AirPods vezérlést, közvetlenül tölt le RSS csatornákat és epizódokat (`CapacitorHttp` — nincs szükség külső szerverre), és az iOS Fájlok alkalmazással importál/exportál `.opml` fájlokat.

---

## 1. Automatikus .ipa fordítás GitHub-on (Ajánlott — Mac nem szükséges!)

A repó tartalmazza a kész **`.github/workflows/ios-ipa.yml`** GitHub Actions munkafolyamatot, amely felhős macOS gépen (`macos-latest`) lefordítja az `.ipa` fájlt.

### Lépések:
1. **Töltsd fel a projektet GitHub-ra:**
   ```bash
   git init
   git add .
   git commit -m "Earful iOS + Android"
   git branch -M main
   git remote add origin https://github.com/FELHASZNALONEVED/earful.git
   git push -u origin main
   ```
2. **Nyisd meg a GitHub-on az `Actions` fület:**
   - A push után az **Earful — iOS (.ipa)** munkafolyamat automatikusan elindul (vagy kézzel is elindíthatod a **Run workflow** gombbal).
   - Kb. 4–6 perc alatt lefordítja a webes appot és az Xcode projektet.
3. **Töltsd le a kész `.ipa` fájlt:**
   - Kattints a zöld pipás workflow futásra, majd alul az **Artifacts** résznél töltsd le az **`Earful-iOS-IPA`** csomagot.
   - Ebben található az **`Earful-iOS-unsigned.ipa`** fájl.

> **Ha `"The job was not acquired by Runner of type hosted"` / `"Internal server error"` hibát látsz:**  
> Ez a GitHub szerveroldali macOS gépkapacitási vagy kvótahibája (még a kód fordítása előtt történik). Nyomd meg a **Re-run all jobs** gombot, vagy a **Run workflow** menüben válassz másik `macos_runner` opciót (`macos-latest`, `macos-26`, `macos-15-intel`). Privát repónál a macOS runner percek korlátozottak az ingyenes csomagban — publikus repónál a standard macOS futtatás ingyenes.

---

## 2. Telepítés iPhone-ra (Apple Developer előfizetés NÉLKÜL)

Az aláíratlan (`Earful-iOS-unsigned.ipa`) fájlt az alábbi ingyenes eszközök egyikével tudod feltenni iPhone-ra (ingyenes Apple ID-val is működik):
- **Sideloadly** (Windows / macOS): Húzd bele az `.ipa` fájlt, add meg az Apple ID-dat, és kattints a **Start** gombra.
- **AltStore / SideStore**: Telepítés közvetlenül PC-ről vagy Wi-Fi-n / eszközön frissítve.
- **TrollStore** (támogatott iOS verziókon): Közvetlen, 7 napos lejárat nélküli telepítés.

*(Megjegyzés: Ingyenes Apple ID-val telepített appoknál iPhone-on az első indítás előtt a **Beállítások → Általános → VPN és eszközkezelés** menüben meg kell bízni a fejlesztői profilban.)*

---

## 3. Aláírt .ipa készítése GitHub-on (Apple Developer fiókkal — opcionális)

Ha rendelkezel fizetős Apple Developer fiókkal (TestFlight / Ad-Hoc), add hozzá ezeket a **GitHub Repository Secrets** beállításokban (**Settings → Secrets and variables → Actions**):
- `APPLE_CERTIFICATE_P12_BASE64`: A `.p12` fejlesztői/terjesztői tanúsítvány base64-kódolva (`base64 -i cert.p12`)
- `APPLE_CERTIFICATE_PASSWORD`: A `.p12` fájl jelszava
- `APPLE_PROVISIONING_PROFILE_BASE64`: A `.mobileprovision` profil base64-kódolva (`hu.earful.podcast` Bundle ID-ra)
- `APPLE_TEAM_ID`: A 10 karakteres Apple Team ID

Ezután az **Actions → Earful — iOS (.ipa) → Run workflow** menüben válaszd a `signed` módot.

---

## 4. Helyi fordítás macOS gépen (`build-ios.sh`)

Ha van saját Mac-ed Xcode-dal és Node.js 24+ környezettel:
```bash
chmod +x build-ios.sh
./build-ios.sh
```
A kész fájl az `output/earful-unsigned.ipa` útvonalon jön létre.
