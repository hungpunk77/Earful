import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const IOS_DIR = path.join(ROOT_DIR, 'ios');
const IOS_APP_DIR = path.join(IOS_DIR, 'App');
const IOS_TARGET_DIR = path.join(IOS_APP_DIR, 'App');
const INFO_PLIST_PATH = path.join(IOS_TARGET_DIR, 'Info.plist');
const APP_DELEGATE_PATH = path.join(IOS_TARGET_DIR, 'AppDelegate.swift');
const CAPACITOR_VIEW_PATH = path.join(IOS_TARGET_DIR, 'CapacitorView.swift');
const PBXPROJ_PATH = path.join(IOS_APP_DIR, 'App.xcodeproj', 'project.pbxproj');
const APPICON_DIR = path.join(IOS_TARGET_DIR, 'Assets.xcassets', 'AppIcon.appiconset');

if (!fs.existsSync(IOS_TARGET_DIR)) {
  console.log('iOS mappa még nem létezik, natív iOS konfiguráció kihagyva.');
  process.exit(0);
}

// 1. Patch Info.plist (Background Audio, ATS, File Sharing, Display Name, Compliance)
if (fs.existsSync(INFO_PLIST_PATH)) {
  let plist = fs.readFileSync(INFO_PLIST_PATH, 'utf-8');

  // Ensure display name is Earful
  plist = plist.replace(
    /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
    '$1Earful$2'
  );

  const ensurePlistKey = (key, valueXml) => {
    if (plist.includes(`<key>${key}</key>`)) return;
    plist = plist.replace(
      '</dict>\n</plist>',
      `\t<key>${key}</key>\n${valueXml}\n</dict>\n</plist>`
    );
  };

  ensurePlistKey(
    'UIBackgroundModes',
    '\t<array>\n\t\t<string>audio</string>\n\t</array>'
  );
  ensurePlistKey(
    'NSAppTransportSecurity',
    '\t<dict>\n\t\t<key>NSAllowsArbitraryLoads</key>\n\t\t<true/>\n\t</dict>'
  );
  ensurePlistKey('UIFileSharingEnabled', '\t<true/>');
  ensurePlistKey('LSSupportsOpeningDocumentsInPlace', '\t<true/>');
  ensurePlistKey('ITSAppUsesNonExemptEncryption', '\t<false/>');
  ensurePlistKey('UIStatusBarStyle', '\t<string>UIStatusBarStyleLightContent</string>');

  fs.writeFileSync(INFO_PLIST_PATH, plist, 'utf-8');
}

// 2. Patch AppDelegate.swift for AVAudioSession background playback & remote controls
if (fs.existsSync(APP_DELEGATE_PATH)) {
  const appDelegateSwift = `import UIKit
import AVFoundation
import Capacitor

class AppDelegate: NSObject, UIApplicationDelegate {

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        configureAudioSession()
        application.beginReceivingRemoteControlEvents()
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        return ApplicationDelegateProxy.shared.application(application, supportedInterfaceOrientationsFor: window)
    }

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .spokenAudio, options: [])
            try session.setActive(true)
        } catch {
            try? session.setCategory(.playback)
            try? session.setActive(true)
        }
    }
}
`;
  fs.writeFileSync(APP_DELEGATE_PATH, appDelegateSwift, 'utf-8');
}

// 3. Configure CapacitorView.swift with EarfulBridgeViewController + EarfulNativePlugin
if (fs.existsSync(CAPACITOR_VIEW_PATH)) {
  const capacitorViewSwift = `import SwiftUI
import UIKit
import WebKit
import AVFoundation
import UniformTypeIdentifiers
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public init() {}

    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        return EarfulBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

public class EarfulBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(EarfulNativePlugin())
    }

    override open func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.allowsInlineMediaPlayback = true
        config.allowsAirPlayForMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        return config
    }

    override open func viewDidLoad() {
        super.viewDidLoad()
        let bg = UIColor(red: 11.0 / 255.0, green: 13.0 / 255.0, blue: 18.0 / 255.0, alpha: 1.0)
        view.backgroundColor = bg
        webView?.isOpaque = false
        webView?.backgroundColor = bg
        webView?.scrollView.backgroundColor = bg
        webView?.allowsBackForwardNavigationGestures = false
    }
}

@objc(EarfulNativePlugin)
public class EarfulNativePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    public let identifier = "EarfulNativePlugin"
    public let jsName = "EarfulNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isIgnoringBatteryOptimizations", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestIgnoreBatteryOptimizations", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkStoragePermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestStoragePermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveFileToDownloads", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pickOpmlFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSystemLocale", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setBackgroundPlayback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSystemBarStyle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "exitApp", returnType: CAPPluginReturnPromise)
    ]

    private var pendingOpmlCall: CAPPluginCall?

    @objc func isIgnoringBatteryOptimizations(_ call: CAPPluginCall) {
        call.resolve(["granted": true])
    }

    @objc func requestIgnoreBatteryOptimizations(_ call: CAPPluginCall) {
        call.resolve(["requested": true])
    }

    @objc func checkStoragePermission(_ call: CAPPluginCall) {
        call.resolve(["granted": true])
    }

    @objc func requestStoragePermission(_ call: CAPPluginCall) {
        call.resolve(["granted": true])
    }

    @objc func getSystemLocale(_ call: CAPPluginCall) {
        let preferred = Locale.preferredLanguages.first ?? Locale.current.identifier
        let locale = Locale(identifier: preferred)
        let language: String
        if #available(iOS 16.0, *) {
            language = locale.language.languageCode?.identifier ?? "en"
        } else {
            language = locale.languageCode ?? "en"
        }
        call.resolve([
            "language": language,
            "tag": preferred
        ])
    }

    @objc func setBackgroundPlayback(_ call: CAPPluginCall) {
        let active = call.getBool("active") ?? false
        if active {
            let session = AVAudioSession.sharedInstance()
            try? session.setCategory(.playback, mode: .spokenAudio, options: [])
            try? session.setActive(true)
        }
        call.resolve(["ok": true])
    }

    @objc func setSystemBarStyle(_ call: CAPPluginCall) {
        let isDark = call.getBool("isDark") ?? true
        let bgHex = call.getString("backgroundColor") ?? (isDark ? "#0B0D12" : "#F8FAFC")
        let color = UIColor(earfulHex: bgHex) ?? (isDark ? UIColor.black : UIColor.white)

        DispatchQueue.main.async {
            self.bridge?.statusBarStyle = isDark ? .lightContent : .darkContent
            self.bridge?.viewController?.setNeedsStatusBarAppearanceUpdate()
            self.bridge?.viewController?.view.backgroundColor = color
            self.webView?.backgroundColor = color
            self.webView?.scrollView.backgroundColor = color
        }
        call.resolve()
    }

    @objc func saveFileToDownloads(_ call: CAPPluginCall) {
        let rawName = call.getString("filename") ?? "earful-subscriptions.opml"
        let safeName = (rawName as NSString).lastPathComponent.isEmpty ? "earful-subscriptions.opml" : (rawName as NSString).lastPathComponent
        let content = call.getString("content") ?? ""

        guard let docsDir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else {
            call.reject("Unable to access iOS Documents directory.")
            return
        }

        let targetUrl = docsDir.appendingPathComponent(safeName)
        do {
            try content.write(to: targetUrl, atomically: true, encoding: .utf8)
        } catch {
            call.reject("Failed to write file: \\(error.localizedDescription)")
            return
        }

        DispatchQueue.main.async {
            if let vc = self.bridge?.viewController {
                let activity = UIActivityViewController(activityItems: [targetUrl], applicationActivities: nil)
                if let popover = activity.popoverPresentationController {
                    popover.sourceView = vc.view
                    popover.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 0, height: 0)
                    popover.permittedArrowDirections = []
                }
                vc.present(activity, animated: true)
            }
            call.resolve([
                "saved": true,
                "location": "Files / Earful/\\(safeName)"
            ])
        }
    }

    @objc func pickOpmlFile(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else {
                call.reject("Unable to present file picker.")
                return
            }
            if let existing = self.pendingOpmlCall {
                existing.resolve(["picked": false])
                self.pendingOpmlCall = nil
            }
            self.pendingOpmlCall = call
            let picker = UIDocumentPickerViewController(
                forOpeningContentTypes: [UTType.xml, UTType.plainText, UTType.data, UTType.item],
                asCopy: true
            )
            picker.delegate = self
            picker.allowsMultipleSelection = false
            vc.present(picker, animated: true)
        }
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let call = pendingOpmlCall else { return }
        pendingOpmlCall = nil

        guard let url = urls.first else {
            call.resolve(["picked": false])
            return
        }

        let accessed = url.startAccessingSecurityScopedResource()
        defer {
            if accessed {
                url.stopAccessingSecurityScopedResource()
            }
        }

        do {
            let data = try Data(contentsOf: url)
            guard data.count <= 10 * 1024 * 1024 else {
                call.reject("Selected file is too large.")
                return
            }
            var content = String(data: data, encoding: .utf8) ?? String(data: data, encoding: .isoLatin1) ?? ""
            if content.hasPrefix("\\u{FEFF}") {
                content.removeFirst()
            }
            call.resolve([
                "picked": true,
                "filename": url.lastPathComponent,
                "content": content
            ])
        } catch {
            call.reject("Failed to read OPML file: \\(error.localizedDescription)")
        }
    }

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        guard let call = pendingOpmlCall else { return }
        pendingOpmlCall = nil
        call.resolve(["picked": false])
    }

    @objc func exitApp(_ call: CAPPluginCall) {
        call.resolve()
    }
}

private extension UIColor {
    convenience init?(earfulHex: String) {
        let cleaned = earfulHex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        guard cleaned.count == 6, let val = UInt64(cleaned, radix: 16) else { return nil }
        let r = CGFloat((val >> 16) & 0xFF) / 255.0
        let g = CGFloat((val >> 8) & 0xFF) / 255.0
        let b = CGFloat(val & 0xFF) / 255.0
        self.init(red: r, green: g, blue: b, alpha: 1.0)
    }
}
`;
  fs.writeFileSync(CAPACITOR_VIEW_PATH, capacitorViewSwift, 'utf-8');
}

// 4. Patch project.pbxproj bundle identifier & version metadata cleanly
if (fs.existsSync(PBXPROJ_PATH)) {
  let pbx = fs.readFileSync(PBXPROJ_PATH, 'utf-8');
  pbx = pbx.replace(
    /PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g,
    'PRODUCT_BUNDLE_IDENTIFIER = hu.earful.podcast;'
  );
  fs.writeFileSync(PBXPROJ_PATH, pbx, 'utf-8');
}

// 5. Generate/copy 1024x1024 opaque AppIcon-512@2x.png
if (fs.existsSync(APPICON_DIR)) {
  const destIcon = path.join(APPICON_DIR, 'AppIcon-512@2x.png');
  const icon1024 = path.join(ROOT_DIR, 'public', 'ios-icon-1024.png');
  const icon512 = path.join(ROOT_DIR, 'public', 'pwa-512x512.png');

  if (fs.existsSync(icon1024)) {
    fs.copyFileSync(icon1024, destIcon);
  } else if (fs.existsSync(icon512)) {
    let converted = false;
    try {
      execFileSync('sips', ['-z', '1024', '1024', icon512, '--out', destIcon], {
        stdio: 'ignore',
      });
      converted = true;
    } catch {
      try {
        execFileSync(
          'convert',
          [icon512, '-resize', '1024x1024', '-background', '#020408', '-alpha', 'remove', '-alpha', 'off', destIcon],
          { stdio: 'ignore' }
        );
        converted = true;
      } catch {
        // fallback below
      }
    }
    if (!converted) {
      fs.copyFileSync(icon512, destIcon);
    }
  }
}

console.log('iOS natív Earful konfiguráció (háttér-lejátszás, ATS, OPML fájlválasztó, 1024px ikon) beállítva.');