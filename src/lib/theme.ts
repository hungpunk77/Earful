import type { AccentColor, AppLanguage, AppSettings, FontSizeScale } from '../types/podcast';
import { syncNativeSystemBars } from './androidNative';
import { resolveAppLanguage } from './i18n';

export const ACCENT_PALETTES: Record<
  AccentColor,
  { label: string; primary: string; hover: string; soft: string; contrast: string }
> = {
  sky: {
    label: 'Cián',
    primary: '#06B6D4',
    hover: '#0891B2',
    soft: 'rgba(6, 182, 212, 0.16)',
    contrast: '#031922',
  },
  amber: {
    label: 'Borostyán',
    primary: '#F59E0B',
    hover: '#D97706',
    soft: 'rgba(245, 158, 11, 0.14)',
    contrast: '#0B0D12',
  },
  emerald: {
    label: 'Smaragd',
    primary: '#10B981',
    hover: '#059669',
    soft: 'rgba(16, 185, 129, 0.14)',
    contrast: '#062016',
  },
  indigo: {
    label: 'Kobalt',
    primary: '#6366F1',
    hover: '#4F46E5',
    soft: 'rgba(99, 102, 241, 0.16)',
    contrast: '#FFFFFF',
  },
  rose: {
    label: 'Korall',
    primary: '#F43F5E',
    hover: '#E11D48',
    soft: 'rgba(244, 63, 94, 0.15)',
    contrast: '#FFFFFF',
  },
};

export const FONT_SIZE_MAP: Record<FontSizeScale, { label: string; px: string }> = {
  sm: { label: 'Kicsi', px: '14px' },
  md: { label: 'Normál', px: '16px' },
  lg: { label: 'Nagy', px: '18px' },
  xl: { label: 'Extra nagy', px: '20px' },
};

export function applyThemeSettings(settings: AppSettings, resolvedLang?: AppLanguage) {
  const root = document.documentElement;
  if (settings.themeMode === 'light') {
    root.classList.remove('dark', 'amoled');
  } else if (settings.themeMode === 'amoled') {
    root.classList.add('dark', 'amoled');
  } else {
    root.classList.add('dark');
    root.classList.remove('amoled');
  }

  const palette = ACCENT_PALETTES[settings.accentColor] || ACCENT_PALETTES.sky;
  root.style.setProperty('--accent-primary', palette.primary);
  root.style.setProperty('--accent-hover', palette.hover);
  root.style.setProperty('--accent-soft', palette.soft);
  root.style.setProperty('--accent-contrast', palette.contrast);

  const fontSize = FONT_SIZE_MAP[settings.fontSize] || FONT_SIZE_MAP.md;
  root.style.setProperty('--app-font-size', fontSize.px);
  root.lang = resolvedLang || resolveAppLanguage(settings.language);

  const bgColor =
    settings.themeMode === 'light' ? '#F8FAFC' : settings.themeMode === 'amoled' ? '#000000' : '#0B0D12';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', bgColor);
  }
  void syncNativeSystemBars(settings.themeMode !== 'light', bgColor);
}
