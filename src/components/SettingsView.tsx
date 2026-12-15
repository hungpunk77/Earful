import React, { memo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BatteryCharging,
  Bell,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  FileDown,
  FileUp,
  Gauge,
  Globe,
  HardDrive,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { isNativeApp, isNativeIosApp, pickNativeOpmlFile } from '../lib/androidNative';
import { formatBytes } from '../lib/format';
import { getDateLocale, LANGUAGE_OPTIONS, useI18n } from '../lib/i18n';
import { ACCENT_PALETTES, FONT_SIZE_MAP } from '../lib/theme';
import type {
  AccentColor,
  AppLanguage,
  AppSettings,
  FontSizeScale,
  LanguagePreference,
  ThemeMode,
} from '../types/podcast';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  resolvedLanguage: AppLanguage;
  subscriptionCount: number;
  downloadCount: number;
  totalDownloadBytes: number;
  batteryExemptStatus: 'granted' | 'denied' | 'web';
  storagePermStatus: 'granted' | 'denied' | 'web';
  lastSyncAt: number | null;
  onRequestBatteryExempt: () => void;
  onRequestStoragePermission: () => void;
  onRefreshPermissions: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearAllDownloads: () => void;
  onExportOpml: () => void;
  onImportOpmlFile: (file: File) => void;
  onImportOpmlText: (xmlText: string) => void;
  onOpmlPickError: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = memo(({
  settings,
  resolvedLanguage,
  subscriptionCount,
  downloadCount,
  totalDownloadBytes,
  batteryExemptStatus,
  storagePermStatus,
  lastSyncAt,
  onRequestBatteryExempt,
  onRequestStoragePermission,
  onRefreshPermissions,
  onUpdateSettings,
  onClearAllDownloads,
  onExportOpml,
  onImportOpmlFile,
  onImportOpmlText,
  onOpmlPickError,
}) => {
  const { lang, t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [docModal, setDocModal] = useState<{ title: string; content: string; filename: string } | null>(null);

  const openProjectFile = async (filename: string, title: string) => {
    const fallbackDocs: Record<string, string> = {
      'build.sh':
        'Build the Android APK from the project root:\n\n1. chmod +x build.sh\n2. ./build.sh\n\nThe compiled APK will be output to output/earful.apk.',
      'build-ios.sh':
        'Build the iOS IPA on macOS or via GitHub Actions (.github/workflows/ios-ipa.yml):\n\n1. chmod +x build-ios.sh\n2. ./build-ios.sh\n\nThe compiled IPA will be output to output/earful-unsigned.ipa.',
      'SETUP_ANDROID_DEV.md':
        'Android Development Environment:\n\n- Node.js 20+ and npm\n- OpenJDK 17\n- Android Studio / SDK Platform 34\n- Run: ./build.sh -> output/earful.apk',
      'SETUP_IOS_DEV.md':
        'iOS IPA Build via GitHub Actions:\n\n1. Push repository to GitHub\n2. Open Actions -> Earful — iOS (.ipa)\n3. Download Earful-iOS-IPA artifact (Earful-iOS-unsigned.ipa)\n4. Install on iPhone using Sideloadly, AltStore, SideStore, or TrollStore.',
    };
    try {
      const res = await fetch(`/api/project-file/${encodeURIComponent(filename)}`);
      const contentType = res.headers.get('content-type') || '';
      const text = await res.text();
      if (!res.ok || contentType.includes('text/html') || text.trim().startsWith('<')) {
        setDocModal({
          title,
          filename,
          content: fallbackDocs[filename] || t.docAvailableRoot,
        });
        return;
      }
      setDocModal({ title, content: text, filename });
    } catch {
      setDocModal({
        title,
        filename,
        content: fallbackDocs[filename] || t.docOfflineUnavailable,
      });
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const requestNotificationPermission = async (enabled: boolean) => {
    onUpdateSettings({ notifyNewEpisodes: enabled });
    if (enabled && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const handleImportOpmlClick = async () => {
    if (isNativeApp()) {
      const result = await pickNativeOpmlFile();
      if (result.status === 'picked') {
        onImportOpmlText(result.content);
        return;
      }
      if (result.status === 'cancelled') {
        return;
      }
      if (result.status === 'error') {
        onOpmlPickError(result.message || t.toastOpmlPickError);
        return;
      }
      // Fall through to input element only if native picker method isn't available
    }
    fileInputRef.current?.click();
  };

  const refreshHours = Math.min(24, Math.max(1, settings.refreshIntervalHours || 6));
  const refreshSliderPct = ((refreshHours - 1) / (24 - 1)) * 100;

  return (
    <div className="space-y-4 sm:space-y-7 max-w-4xl min-w-0 overflow-x-hidden">
      {/* Stylized EARFUL Brand Banner matching App Icon */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#020408] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            background:
              'radial-gradient(circle at 22% 50%, rgba(14, 165, 233, 0.24), transparent 55%), radial-gradient(circle at 75% 50%, rgba(56, 189, 248, 0.16), transparent 60%)',
          }}
        />
        <div className="relative z-10 flex items-center gap-4">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_uzvc92uzvc92uzvc_0102b7ff.jfif"
            alt="Earful icon"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-cyan-500/30 shadow-lg shrink-0"
          />
          <div className="min-w-0">
            <svg
              viewBox="0 0 280 56"
              className="h-9 sm:h-11 w-auto max-w-full drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]"
              role="img"
              aria-label="EARFUL"
            >
              <defs>
                <linearGradient id="earfulWordmarkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E0F7FF" />
                  <stop offset="52%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
              </defs>
              <text
                x="4"
                y="43"
                transform="skewX(-11)"
                fill="url(#earfulWordmarkGrad)"
                stroke="#031320"
                strokeWidth="3.5"
                paintOrder="stroke"
                fontFamily="'Space Grotesk', system-ui, -apple-system, sans-serif"
                fontWeight="800"
                fontSize="44"
                letterSpacing="4"
              >
                EARFUL
              </text>
            </svg>
            <p className="text-xs sm:text-sm text-cyan-100/75 truncate mt-0.5">
              {t.settingsSubtitle}
            </p>
          </div>
        </div>

        <div className="relative z-10 self-start sm:self-center">
          <PWAInstallButton />
        </div>
      </div>

      {/* 0. Language Selector (Default Automatic based on Android OS locale, fallback English) */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.languageTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.languageDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {([
            { id: 'auto' as LanguagePreference, nativeLabel: t.languageAuto },
            ...LANGUAGE_OPTIONS.map((opt) => ({
              id: opt.id as LanguagePreference,
              nativeLabel: opt.nativeLabel,
            })),
          ]).map((opt) => {
            const active = (settings.language || 'auto') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ language: opt.id })}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-medium border transition-all cursor-pointer truncate ${
                  active
                    ? 'border-transparent shadow-sm font-semibold'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0D12] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                    : undefined
                }
              >
                {opt.nativeLabel}
              </button>
            );
          })}
        </div>

        {(settings.language || 'auto') === 'auto' && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.languageAutoActive(
              LANGUAGE_OPTIONS.find((o) => o.id === resolvedLanguage)?.nativeLabel || 'English'
            )}
          </p>
        )}
      </section>

      {/* 1. Unified Permissions Check (Android & Web only; iOS uses sandbox & background audio natively) */}
      {!isNativeIosApp() && (
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t.permissionsTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.permissionsSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshPermissions}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            title={t.permissionsRefresh}
            aria-label={t.permissionsRefresh}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
          {/* Storage Permission Row */}
          <div className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <HardDrive className="w-4 h-4 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.storagePermTitle}
                </p>
                <div className="flex items-center gap-1.5 text-xs">
                  {storagePermStatus === 'granted' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.storagePermGranted}
                    </span>
                  ) : storagePermStatus === 'denied' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {t.storagePermDenied}
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      {t.storagePermWeb}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {storagePermStatus !== 'granted' && (
              <button
                type="button"
                onClick={onRequestStoragePermission}
                className="min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
              >
                <span>{t.allowButton}</span>
              </button>
            )}
          </div>

          {/* Battery Optimization Exemption Row */}
          <div className="py-3.5 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <BatteryCharging className="w-4 h-4 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.batteryPermTitle}
                </p>
                <div className="flex items-center gap-1.5 text-xs">
                  {batteryExemptStatus === 'granted' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.batteryPermGranted}
                    </span>
                  ) : batteryExemptStatus === 'denied' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {t.batteryPermDenied}
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      {t.batteryPermWeb}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {batteryExemptStatus !== 'granted' && (
              <button
                type="button"
                onClick={onRequestBatteryExempt}
                className="min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
              >
                <span>{t.allowButton}</span>
              </button>
            )}
          </div>
        </div>
      </section>
      )}

      {/* 2. Appearance & UI Customization */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-4 sm:space-y-6">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.appearanceTitle}
          </h2>
        </div>

        {/* Theme Mode */}
        <div className="space-y-2.5">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
            {t.themeStyleLabel}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'dark', label: t.themeDark },
                { id: 'amoled', label: t.themeAmoled },
                { id: 'light', label: t.themeLight },
              ] as { id: ThemeMode; label: string }[]
            ).map((mode) => {
              const active = settings.themeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeMode: mode.id })}
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                    active
                      ? 'border-transparent shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0D12] text-slate-700 dark:text-slate-300'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                      : undefined
                  }
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color */}
        <div className="space-y-2.5">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
            {t.accentColorLabel}
          </label>
          <div className="flex flex-wrap gap-2.5">
            {(Object.keys(ACCENT_PALETTES) as AccentColor[]).map((colorKey) => {
              const pal = ACCENT_PALETTES[colorKey];
              const active = settings.accentColor === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => onUpdateSettings({ accentColor: colorKey })}
                  className={`min-h-[42px] px-3.5 rounded-xl border flex items-center gap-2 text-sm font-medium cursor-pointer transition-colors ${
                    active
                      ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: pal.primary }}
                  />
                  <span>{t.accentNames[colorKey]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Size & Density */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Type className="w-4 h-4" />
              <span>{t.fontSizeLabel}</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(FONT_SIZE_MAP) as FontSizeScale[]).map((sz) => {
                const active = settings.fontSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: sz })}
                    className={`min-h-[44px] px-1.5 py-1 rounded-xl text-xs leading-tight font-semibold border cursor-pointer ${
                      active
                        ? 'border-transparent'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                    style={
                      active
                        ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                        : undefined
                    }
                  >
                    {t.fontSizeNames[sz]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
              {t.densityLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'comfortable', label: t.densityComfortable },
                { id: 'compact', label: t.densityCompact },
              ].map((d) => {
                const active = settings.density === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onUpdateSettings({ density: d.id as 'comfortable' | 'compact' })}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                      active
                        ? 'border-transparent'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                    style={
                      active
                        ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                        : undefined
                    }
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Playback Speed */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Gauge className="w-4 h-4" />
              <span>{t.playbackSpeedTitle}</span>
            </label>
            <span className="text-sm font-mono-num font-bold" style={{ color: 'var(--accent-primary)' }}>
              {settings.playbackSpeed.toFixed(2).replace(/\.00$/, '')}×
            </span>
          </div>

          <input
            type="range"
            min={0.5}
            max={3.0}
            step={0.05}
            value={settings.playbackSpeed}
            onChange={(e) => onUpdateSettings({ playbackSpeed: Number(e.target.value) })}
            className="w-full earful-slider"
            style={
              {
                '--slider-pct': `${((settings.playbackSpeed - 0.5) / (3.0 - 0.5)) * 100}%`,
              } as React.CSSProperties
            }
            aria-label={t.playbackSpeedTitle}
          />

          <div className="flex flex-wrap gap-2">
            {[0.75, 1.0, 1.25, 1.5, 1.75, 2.0].map((sp) => {
              const active = Math.abs(settings.playbackSpeed - sp) < 0.01;
              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onUpdateSettings({ playbackSpeed: sp })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono-num font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'border-transparent'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0D12] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                      : undefined
                  }
                >
                  {sp}×
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Auto-Sync & Download Preferences */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Download className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.syncStorageTitle}
          </h2>
        </div>

        {/* Auto-sync interval (1–24 hours, default 6 hours) */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {t.autoSyncLabel}
              </span>
            </div>
            <span className="text-sm font-mono-num font-bold shrink-0" style={{ color: 'var(--accent-primary)' }}>
              {t.everyNHours(refreshHours)}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={24}
            step={1}
            value={refreshHours}
            onChange={(e) => onUpdateSettings({ refreshIntervalHours: Number(e.target.value) })}
            className="w-full earful-slider"
            style={{ '--slider-pct': `${refreshSliderPct}%` } as React.CSSProperties}
            aria-label={t.autoSyncLabel}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[1, 3, 6, 12, 24].map((h) => {
                const active = refreshHours === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onUpdateSettings({ refreshIntervalHours: h })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'border-transparent'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-slate-600 dark:text-slate-300'
                    }`}
                    style={
                      active
                        ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                        : undefined
                    }
                  >
                    {t.hoursUnit(h)}
                  </button>
                );
              })}
            </div>

            {lastSyncAt && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                {t.lastSyncLabel(
                  new Date(lastSyncAt).toLocaleTimeString(getDateLocale(lang), {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                )}
              </span>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
          <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.wifiOnlyLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.wifiOnlyDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.wifiOnlyDownload}
              onChange={(e) => onUpdateSettings({ wifiOnlyDownload: e.target.checked })}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 cursor-pointer"
            />
          </label>

          <label className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.autoDownloadNewLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.autoDownloadNewDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoDownloadNew}
              onChange={(e) => onUpdateSettings({ autoDownloadNew: e.target.checked })}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 cursor-pointer"
            />
          </label>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.maxEpisodesLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.maxEpisodesDesc}
              </p>
            </div>
            <select
              value={settings.maxDownloadsPerChannel}
              onChange={(e) => onUpdateSettings({ maxDownloadsPerChannel: Number(e.target.value) })}
              className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-[#0B0D12] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              {[1, 3, 5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {t.nEpisodesOption(n)}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.offlineLibrarySizeLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {t.offlineLibrarySizeDesc(downloadCount, formatBytes(totalDownloadBytes))}
              </p>
            </div>
            <button
              type="button"
              disabled={downloadCount === 0}
              onClick={onClearAllDownloads}
              className="min-h-[42px] px-4 rounded-xl text-xs font-semibold text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.deleteAllDownloads}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Notifications Preferences */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.notificationsTitle}
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.notifyNewEpisodesLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.notifyNewEpisodesDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifyNewEpisodes}
              onChange={(e) => requestNotificationPermission(e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 cursor-pointer"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.notifyDownloadCompleteLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.notifyDownloadCompleteDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifyDownloadComplete}
              onChange={(e) => onUpdateSettings({ notifyDownloadComplete: e.target.checked })}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 cursor-pointer"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.notifyLockscreenLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.notifyLockscreenDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifyLockscreenControls}
              onChange={(e) => onUpdateSettings({ notifyLockscreenControls: e.target.checked })}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* 5. OPML Import & Export (Uses native ACTION_OPEN_DOCUMENT wildcard picker on Android so .opml files are selectable in Google Files) */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.opmlTitle}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t.opmlDesc(subscriptionCount)}
        </p>
        <div className="flex flex-wrap gap-3">
          {/* Omit restrictive accept MIME filter so Android WebView fallback also allows .opml selection */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportOpmlFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={handleImportOpmlClick}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            <span>{t.opmlImportButton}</span>
          </button>

          <button
            type="button"
            disabled={subscriptionCount === 0}
            onClick={onExportOpml}
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
          >
            <FileDown className="w-4 h-4" />
            <span>{t.opmlExportButton}</span>
          </button>
        </div>
      </section>

      {/* 6. Android APK Build & Developer Docs */}
      <section className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/Gemini_Generated_Image_uzvc92uzvc92uzvc_0102b7ff.jfif"
            alt="Earful app icon"
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.androidBuildTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.androidBuildDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => openProjectFile('build.sh', t.buildScriptModalTitle)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            <span>{t.viewBuildScript}</span>
          </button>

          <button
            type="button"
            onClick={() => openProjectFile('SETUP_ANDROID_DEV.md', t.devDocsModalTitle)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>{t.viewDevDocs}</span>
          </button>

          <button
            type="button"
            onClick={() => openProjectFile('build-ios.sh', t.iosBuildScriptModalTitle)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            <span>{t.viewIosBuildScript}</span>
          </button>

          <button
            type="button"
            onClick={() => openProjectFile('SETUP_IOS_DEV.md', t.iosDocsModalTitle)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>{t.viewIosDocs}</span>
          </button>
        </div>
      </section>

      {/* File Viewer Modal */}
      <AnimatePresence>
        {docModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {docModal.title}
                </h3>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadTextFile(docModal.filename, docModal.content)}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                  >
                    {t.downloadFile}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocModal(null)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    aria-label={t.close}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <pre className="p-4 overflow-auto text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-[#0B0D12] whitespace-pre-wrap">
                {docModal.content}
              </pre>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
