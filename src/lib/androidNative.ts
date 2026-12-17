import type { AppLanguage } from '../types/podcast';
import { mapLocaleToAppLanguage } from './i18n';

interface EarfulNativeBridge {
  isIgnoringBatteryOptimizations?: () => Promise<{ granted: boolean }>;
  requestIgnoreBatteryOptimizations?: () => Promise<{ requested: boolean }>;
  checkStoragePermission?: () => Promise<{ granted: boolean }>;
  requestStoragePermission?: () => Promise<{ granted: boolean }>;
  saveFileToDownloads?: (opts: {
    filename: string;
    content: string;
    mimeType?: string;
  }) => Promise<{ saved: boolean; location?: string }>;
  pickOpmlFile?: () => Promise<{ picked: boolean; filename?: string; content?: string }>;
  getSystemLocale?: () => Promise<{ language?: string; tag?: string }>;
  setBackgroundPlayback?: (opts: {
    active: boolean;
    playing?: boolean;
    title?: string;
    artist?: string;
    positionSec?: number;
    durationSec?: number;
  }) => Promise<{ ok: boolean }>;
  setSystemBarStyle?: (opts: {
    isDark: boolean;
    backgroundColor?: string;
  }) => Promise<void>;
  exitApp?: () => Promise<void>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    EarfulNative?: EarfulNativeBridge;
  };
}

const BATTERY_PROMPT_STORAGE_KEY = 'earful_battery_prompt_seen_v1';
const BATTERY_WEB_ACK_KEY = 'earful_battery_web_ack_v1';
const STORAGE_PROMPT_SEEN_KEY = 'earful_storage_prompt_seen_v1';
const STORAGE_WEB_ACK_KEY = 'earful_storage_web_ack_v1';

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  return ((window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor) || null;
}

export function getNativePlatform(): 'android' | 'ios' | 'web' {
  const cap = getCapacitor();
  if (!cap) return 'web';
  const platform = cap.getPlatform?.();
  if (platform === 'ios') return 'ios';
  if (platform === 'android') return 'android';
  if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return 'android';
  }
  return cap.Plugins?.EarfulNative ? 'android' : 'web';
}

export function isNativeApp(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return true;
  }
  const platform = cap.getPlatform?.();
  if (platform === 'android' || platform === 'ios') return true;
  return Boolean(cap.Plugins?.EarfulNative);
}

export function isNativeIosApp(): boolean {
  return getNativePlatform() === 'ios';
}

export function isNativeAndroidApp(): boolean {
  return getNativePlatform() === 'android';
}

export function hasSeenBatteryPrompt(): boolean {
  try {
    return localStorage.getItem(BATTERY_PROMPT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markBatteryPromptSeen(): void {
  try {
    localStorage.setItem(BATTERY_PROMPT_STORAGE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function hasSeenStoragePrompt(): boolean {
  try {
    return localStorage.getItem(STORAGE_PROMPT_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markStoragePromptSeen(): void {
  try {
    localStorage.setItem(STORAGE_PROMPT_SEEN_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export async function checkBatteryOptimizationExempt(): Promise<'granted' | 'denied' | 'web'> {
  if (isNativeIosApp()) {
    return 'granted';
  }
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.isIgnoringBatteryOptimizations) {
    try {
      const res = await plugin.isIgnoringBatteryOptimizations();
      return res?.granted ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  try {
    return localStorage.getItem(BATTERY_WEB_ACK_KEY) === '1' ? 'granted' : 'web';
  } catch {
    return 'web';
  }
}

export async function requestBatteryOptimizationExempt(): Promise<boolean> {
  markBatteryPromptSeen();
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.requestIgnoreBatteryOptimizations) {
    try {
      await plugin.requestIgnoreBatteryOptimizations();
      return true;
    } catch {
      return false;
    }
  }
  try {
    localStorage.setItem(BATTERY_WEB_ACK_KEY, '1');
  } catch {
    // ignore
  }
  return false;
}

export async function checkStoragePermission(): Promise<'granted' | 'denied' | 'web'> {
  if (isNativeIosApp()) {
    return 'granted';
  }
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.checkStoragePermission) {
    try {
      const res = await plugin.checkStoragePermission();
      return res?.granted ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  try {
    return localStorage.getItem(STORAGE_WEB_ACK_KEY) === '1' ? 'granted' : 'web';
  } catch {
    return 'web';
  }
}

export async function requestStoragePermission(): Promise<'granted' | 'denied'> {
  markStoragePromptSeen();
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.requestStoragePermission) {
    try {
      const res = await plugin.requestStoragePermission();
      return res?.granted ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  try {
    localStorage.setItem(STORAGE_WEB_ACK_KEY, '1');
  } catch {
    // ignore
  }
  return 'granted';
}

export async function saveNativeDownloadFile(
  filename: string,
  content: string,
  mimeType = 'text/xml'
): Promise<string | null> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.saveFileToDownloads) {
    try {
      const res = await plugin.saveFileToDownloads({ filename, content, mimeType });
      if (res?.saved) {
        return res.location || `Download/${filename}`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export type NativeOpmlPickResult =
  | { status: 'picked'; content: string; filename: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string };

export async function pickNativeOpmlFile(): Promise<NativeOpmlPickResult> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (!plugin?.pickOpmlFile) {
    return { status: 'unsupported' };
  }
  try {
    const res = await plugin.pickOpmlFile();
    if (!res?.picked || typeof res.content !== 'string') {
      return { status: 'cancelled' };
    }
    return {
      status: 'picked',
      content: res.content,
      filename: res.filename || 'subscriptions.opml',
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Failed to open file',
    };
  }
}

export async function setNativeBackgroundPlayback(
  active: boolean,
  title?: string,
  artist?: string,
  playing = true,
  positionSec = 0,
  durationSec = 0
): Promise<void> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.setBackgroundPlayback) {
    try {
      await plugin.setBackgroundPlayback({
        active,
        playing,
        title,
        artist,
        positionSec: Math.max(0, Math.floor(positionSec)),
        durationSec: Math.max(0, Math.floor(durationSec)),
      });
    } catch {
      // ignore if service unavailable
    }
  }
}

export async function getNativeSystemLanguage(): Promise<AppLanguage | null> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (!plugin?.getSystemLocale) {
    return null;
  }
  try {
    const res = await plugin.getSystemLocale();
    return mapLocaleToAppLanguage(res?.tag || res?.language);
  } catch {
    return null;
  }
}

export async function syncNativeSystemBars(
  isDark: boolean,
  backgroundColor?: string
): Promise<void> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.setSystemBarStyle) {
    try {
      await plugin.setSystemBarStyle({ isDark, backgroundColor });
    } catch {
      // ignore on web or unsupported OS versions
    }
  }
}

export async function exitNativeApp(): Promise<void> {
  const cap = getCapacitor();
  const plugin = cap?.Plugins?.EarfulNative;
  if (plugin?.exitApp) {
    try {
      await plugin.exitApp();
    } catch {
      // ignore
    }
  }
}
