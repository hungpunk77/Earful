import type { AppLanguage } from '../types/podcast';
import { getDateLocale } from './i18n';

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  if (h > 0) {
    return `${h}:${pad(m)}:${pad(s)}`;
  }
  return `${m}:${pad(s)}`;
}

export function formatMinutesLabel(minutes: number, lang: AppLanguage = 'en'): string {
  if (lang === 'hu') {
    if (minutes < 60) return `${minutes} perc`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h} óra` : `${h} óra ${m} perc`;
  }
  if (lang === 'de') {
    if (minutes < 60) return `${minutes} Min.`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`;
  }
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();
const formattedDateCache = new Map<string, string>();

export function formatDate(dateStr: string, lang: AppLanguage = 'en'): string {
  if (!dateStr) return '';
  const cacheKey = `${lang}|${dateStr}`;
  const cached = formattedDateCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const ts = Date.parse(dateStr);
  if (Number.isNaN(ts)) return dateStr;

  const locale = getDateLocale(lang);
  let fmt = dateFormatterCache.get(locale);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    dateFormatterCache.set(locale, fmt);
  }

  const formatted = fmt.format(ts);
  if (formattedDateCache.size > 1500) {
    formattedDateCache.clear();
  }
  formattedDateCache.set(cacheKey, formatted);
  return formatted;
}

export const formatDateHu = formatDate;
