import { CapacitorHttp } from '@capacitor/core';
import { XMLParser } from 'fast-xml-parser';
import type { PodcastEpisode, PodcastSearchResult } from '../types/podcast';
import { isNativeApp } from './androidNative';
import {
  COUNTRY_METADATA,
  normalizeCountryCode,
  WORLDWIDE_COUNTRY_CODE,
} from './countries';
import { cleanHtmlText, decodeHtmlEntities, fixMojibake } from './textDecode';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
  parseTagValue: false,
});

const PODCAST_GENRE_IDS: Record<string, number | undefined> = {
  featured: undefined,
  tech: 1318,
  science: 1533,
  business: 1321,
  culture: 1324,
  news: 1489,
  health: 1512,
};

const DISCOVER_QUERIES_HU: Record<string, string[]> = {
  featured: ['magyar', 'podcast magyar'],
  tech: ['technológia magyar', 'informatika podcast', 'kibertámadás'],
  science: ['tudomány podcast', 'történelem magyar'],
  business: ['üzlet podcast', 'pénzügy magyar', 'vállalkozás'],
  culture: ['kultúra podcast', 'irodalom magyar', 'történelem'],
  news: ['hírek magyar', 'közélet podcast'],
  health: ['egészség podcast', 'pszichológia magyar', 'életmód'],
};

const FEED_LANG_STORAGE_KEY = 'earful_feed_lang_v1';
const DISCOVER_CACHE_STORAGE_KEY = 'earful_discover_cache_v2';
const DISCOVER_FRESH_MS = 15 * 60 * 1000; // 15 minutes
const DISCOVER_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours
const FEED_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

const feedLangCache = new Map<string, string>();
let feedLangLoaded = false;

function ensureFeedLangLoaded() {
  if (feedLangLoaded) return;
  feedLangLoaded = true;
  try {
    const raw = localStorage.getItem(FEED_LANG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') feedLangCache.set(k, v);
      }
    }
  } catch {
    // ignore storage errors
  }
}

let langSaveTimer: number | null = null;
function schedulePersistFeedLang() {
  if (langSaveTimer !== null) return;
  langSaveTimer = window.setTimeout(() => {
    langSaveTimer = null;
    try {
      const entries = Array.from(feedLangCache.entries()).slice(-400);
      localStorage.setItem(FEED_LANG_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // ignore storage quota errors
    }
  }, 400);
}

interface DiscoverCacheEntry {
  items: PodcastSearchResult[];
  fetchedAt: number;
}

const discoverMemCache = new Map<string, DiscoverCacheEntry>();
const inflightDiscover = new Map<string, Promise<PodcastSearchResult[]>>();
let discoverCacheLoaded = false;

function ensureDiscoverCacheLoaded() {
  if (discoverCacheLoaded) return;
  discoverCacheLoaded = true;
  try {
    const raw = localStorage.getItem(DISCOVER_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DiscoverCacheEntry>;
      const now = Date.now();
      for (const [cat, entry] of Object.entries(parsed)) {
        if (
          entry &&
          Array.isArray(entry.items) &&
          typeof entry.fetchedAt === 'number' &&
          now - entry.fetchedAt < DISCOVER_MAX_AGE_MS
        ) {
          discoverMemCache.set(cat, entry);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function saveDiscoverCache(cacheKey: string, items: PodcastSearchResult[]) {
  ensureDiscoverCacheLoaded();
  const entry: DiscoverCacheEntry = { items, fetchedAt: Date.now() };
  discoverMemCache.set(cacheKey, entry);
  try {
    const obj: Record<string, DiscoverCacheEntry> = {};
    for (const [k, v] of discoverMemCache.entries()) {
      obj[k] = v;
    }
    localStorage.setItem(DISCOVER_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage errors
  }
}

export function getCachedDiscoverPodcasts(
  category: string,
  country = WORLDWIDE_COUNTRY_CODE
): { items: PodcastSearchResult[]; isFresh: boolean } | null {
  ensureDiscoverCacheLoaded();
  const cacheKey = `${normalizeCountryCode(country)}:${category}`;
  const entry = discoverMemCache.get(cacheKey);
  if (!entry || entry.items.length === 0) return null;
  const age = Date.now() - entry.fetchedAt;
  if (age > DISCOVER_MAX_AGE_MS) return null;
  return {
    items: entry.items,
    isFresh: age < DISCOVER_FRESH_MS,
  };
}


function parseDuration(raw: unknown): number {
  if (!raw) return 0;
  const val =
    typeof raw === 'string'
      ? raw.trim()
      : String((raw as Record<string, unknown>)['#text'] ?? raw).trim();
  if (!val) return 0;
  if (/^\d+$/.test(val)) return parseInt(val, 10);
  const parts = val.split(':').map((p) => parseInt(p, 10));
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function extractText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node).trim();
  if (Array.isArray(node)) return extractText(node[0]);
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj['#text'] !== undefined) return String(obj['#text']).trim();
    if (obj['@_href']) return String(obj['@_href']).trim();
  }
  return '';
}

function extractCategories(channel: Record<string, unknown>): string[] {
  const cats = new Set<string>();
  const collect = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      if (obj['@_text']) cats.add(String(obj['@_text']));
      if (obj['itunes:category']) collect(obj['itunes:category']);
    } else if (typeof node === 'string') {
      cats.add(node);
    }
  };
  collect(channel['itunes:category']);
  collect(channel['category']);
  return Array.from(cats).slice(0, 6);
}

async function nativeGetText(
  url: string,
  timeoutMs = 15000,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const res = await CapacitorHttp.get({
    url,
    headers: {
      'User-Agent': 'EarfulPodcast/1.0',
      Accept: 'application/rss+xml, application/xml, text/xml, application/json, */*',
      ...(extraHeaders || {}),
    },
    connectTimeout: Math.min(8000, timeoutMs),
    readTimeout: timeoutMs,
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`HTTP error (${res.status})`);
  }
  return typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
}

async function nativeGetJson<T>(url: string, timeoutMs = 9000): Promise<T> {
  const res = await CapacitorHttp.get({
    url,
    headers: {
      'User-Agent': 'EarfulPodcast/1.0',
      Accept: 'application/json, text/javascript, */*',
    },
    connectTimeout: Math.min(6000, timeoutMs),
    readTimeout: timeoutMs,
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Search error (${res.status})`);
  }
  if (typeof res.data === 'string') {
    const trimmed = res.data.trim();
    if (trimmed.startsWith('<')) {
      throw new Error('Server returned HTML instead of JSON.');
    }
    return JSON.parse(trimmed) as T;
  }
  return res.data as T;
}

async function parseJsonSafe<T>(res: Response, fallbackMsg: string): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  if (contentType.includes('text/html') || text.trim().startsWith('<')) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(fallbackMsg);
  }
}

function looksForeignScript(text: string): boolean {
  return /[łńśźżćęąěščřžůäößøåæğışçñ]/i.test(text);
}

function hasStrongHungarianSignal(text: string, feedUrl: string): boolean {
  if (looksForeignScript(text)) return false;
  if (/[őűŐŰ]/.test(text)) return true;
  if (
    /\b(magyar|magyarország|adás|műsor|hírek|közélet|tudomány|történelem|üzlet|pénzügy|vállalkozás|egészség|pszichológia|kultúra|beszélgetés|rádió|technológia|irodalom|telex|portfolio|hvg|qbit|partizán|friderikusz|bochkor|checkpoint|képtelen|puzsér|szélsőközép|klubrádió|válasz)\b/i.test(
      text
    )
  ) {
    return true;
  }
  if (/\.hu(\/|$)/i.test(feedUrl)) return true;
  return /[áéíóöúüÁÉÍÓÖÚÜ]/.test(text);
}

function isRecentPodcast(releaseDateRaw: unknown, maxAgeDays = 180): boolean {
  if (typeof releaseDateRaw !== 'string' || !releaseDateRaw) return true;
  const ts = Date.parse(releaseDateRaw);
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts <= maxAgeDays * 24 * 60 * 60 * 1000;
}

function isBlockedPromoFeed(title: string, author: string): boolean {
  return /\b(mediamarkt|media markt|alza|emag)\b/i.test(`${title} ${author}`);
}

type SearchResultWithRelease = PodcastSearchResult & { releaseDate?: string };

function mapItunesItems(rawItems: Record<string, unknown>[]): SearchResultWithRelease[] {
  const seen = new Set<string>();
  const out: SearchResultWithRelease[] = [];
  for (const item of rawItems) {
    const feedUrl = typeof item.feedUrl === 'string' ? item.feedUrl.trim() : '';
    if (!feedUrl || seen.has(feedUrl)) continue;
    seen.add(feedUrl);
    out.push({
      id: String(item.collectionId || feedUrl),
      title: decodeHtmlEntities(fixMojibake(String(item.collectionName || item.trackName || ''))),
      author: decodeHtmlEntities(fixMojibake(String(item.artistName || ''))),
      feedUrl,
      artworkUrl: String(item.artworkUrl600 || item.artworkUrl100 || ''),
      genres: Array.isArray(item.genres) ? item.genres.map(String) : [],
      trackCount: Number(item.trackCount || 0),
      releaseDate: typeof item.releaseDate === 'string' ? item.releaseDate : undefined,
    });
  }
  return out;
}

function withDeadline<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

async function detectNativeFeedLanguage(feedUrl: string): Promise<string> {
  ensureFeedLangLoaded();
  const cached = feedLangCache.get(feedUrl);
  if (cached !== undefined) return cached;
  try {
    // Request only the first 8 KB of the RSS feed so <language> is sniffed without downloading multi-MB XML files
    const xml = await withDeadline(
      nativeGetText(feedUrl, 1800, { Range: 'bytes=0-8191' }),
      1900,
      ''
    );
    if (!xml) return '';
    const match = xml.slice(0, 10000).match(/<language[^>]*>\s*([^<\s]+)\s*<\/language>/i);
    const lang = match ? match[1].toLowerCase().trim() : '';
    feedLangCache.set(feedUrl, lang);
    schedulePersistFeedLang();
    return lang;
  } catch {
    return '';
  }
}

async function isHungarianNativeItem(item: SearchResultWithRelease): Promise<boolean> {
  const combined = `${item.title} ${item.author}`;
  if (looksForeignScript(combined)) return false;
  if (isBlockedPromoFeed(item.title, item.author)) return false;
  // Fast-path heuristic first: zero network calls for clearly Hungarian titles/authors/.hu feeds
  if (hasStrongHungarianSignal(combined, item.feedUrl)) return true;

  const lang = await detectNativeFeedLanguage(item.feedUrl);
  if (lang) {
    return lang === 'hu' || lang.startsWith('hu-') || lang.startsWith('hu_') || lang === 'hun';
  }
  return false;
}

async function filterHungarianNative(
  items: SearchResultWithRelease[],
  requireRecent = false
): Promise<PodcastSearchResult[]> {
  const prefiltered = items.filter((item) => {
    if (looksForeignScript(`${item.title} ${item.author}`)) return false;
    if (isBlockedPromoFeed(item.title, item.author)) return false;
    if (requireRecent && !isRecentPodcast(item.releaseDate, 180)) return false;
    return true;
  });
  const batch = prefiltered.slice(0, 32);

  // Fast synchronous check first, then network check only for ambiguous items under a strict 2s deadline
  const quickDecisions = batch.map((item) => {
    const combined = `${item.title} ${item.author}`;
    if (hasStrongHungarianSignal(combined, item.feedUrl)) return true;
    ensureFeedLangLoaded();
    const cachedLang = feedLangCache.get(item.feedUrl);
    if (cachedLang) {
      return cachedLang === 'hu' || cachedLang.startsWith('hu-') || cachedLang.startsWith('hu_') || cachedLang === 'hun';
    }
    return null; // needs async sniff
  });

  await withDeadline(
    Promise.all(
      batch.map(async (item, idx) => {
        if (quickDecisions[idx] !== null) return;
        const lang = await detectNativeFeedLanguage(item.feedUrl);
        quickDecisions[idx] = Boolean(
          lang && (lang === 'hu' || lang.startsWith('hu-') || lang.startsWith('hu_') || lang === 'hun')
        );
      })
    ),
    2100,
    undefined
  );

  return batch.filter((_, idx) => quickDecisions[idx] === true).slice(0, 24);
}

function matchesNativeLangList(rawLang: string, langs: string[]): boolean {
  if (!rawLang) return false;
  const clean = rawLang.toLowerCase().trim();
  const base = clean.split(/[-_]/)[0];
  return langs.some((target) => clean === target || base === target);
}

function hasNativeCountryTld(feedUrl: string, countryCode: string): boolean {
  const meta = COUNTRY_METADATA[countryCode];
  if (!meta) return false;
  const lower = feedUrl.toLowerCase();
  return meta.tlds.some((tld) => new RegExp(`${tld.replace('.', '\\.')}(/|$)`).test(lower));
}

async function prioritizeCountryNative(
  items: SearchResultWithRelease[],
  countryCode: string
): Promise<PodcastSearchResult[]> {
  const meta = COUNTRY_METADATA[countryCode];
  if (!meta) return items;

  const slice = items.slice(0, 32);
  const scores: number[] = slice.map((item) => (hasNativeCountryTld(item.feedUrl, countryCode) ? 2 : 0));

  await withDeadline(
    Promise.all(
      slice.map(async (item, idx) => {
        if (scores[idx] > 0) return;
        const lang = await detectNativeFeedLanguage(item.feedUrl);
        if (lang && matchesNativeLangList(lang, meta.langs)) {
          scores[idx] = 1;
        }
      })
    ),
    2000,
    undefined
  );

  return slice
    .map((item, idx) => ({ item, score: scores[idx], idx }))
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

async function fetchNativeTopChart(
  storeCountry: string,
  genreId?: number,
  limit = 38
): Promise<SearchResultWithRelease[]> {
  try {
    const genreSeg = genreId ? `/genre=${genreId}` : '';
    const chartJson = await nativeGetJson<{
      feed?: { entry?: { id?: { attributes?: { 'im:id'?: string } } }[] };
    }>(
      `https://itunes.apple.com/${encodeURIComponent(storeCountry)}/rss/toppodcasts/limit=${limit}${genreSeg}/json`,
      6500
    );

    const orderedIds = (chartJson.feed?.entry || [])
      .map((e) => e?.id?.attributes?.['im:id'])
      .filter((id): id is string => Boolean(id));
    if (orderedIds.length === 0) return [];

    const lookupJson = await nativeGetJson<{ results?: Record<string, unknown>[] }>(
      `https://itunes.apple.com/lookup?id=${orderedIds.join(',')}&country=${encodeURIComponent(storeCountry)}`,
      6500
    );
    const mapped = mapItunesItems(lookupJson.results || []);
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    mapped.sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
    return mapped;
  } catch {
    return [];
  }
}

export async function discoverPodcasts(
  category: string,
  country = WORLDWIDE_COUNTRY_CODE
): Promise<PodcastSearchResult[]> {
  const normCountry = normalizeCountryCode(country);
  const cacheKey = `${normCountry}:${category}`;
  const existingInflight = inflightDiscover.get(cacheKey);
  if (existingInflight) return existingInflight;

  const task = (async () => {
    let finalResults: PodcastSearchResult[] = [];

    if (!isNativeApp()) {
      const res = await fetch(
        `/api/podcasts/discover?category=${encodeURIComponent(category)}&country=${encodeURIComponent(normCountry)}`
      );
      const data = await parseJsonSafe<{ results?: PodcastSearchResult[]; error?: string }>(
        res,
        'Podcast directory is currently unavailable.'
      );
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to load');
      finalResults = data.results || [];
    } else {
      const genreId = PODCAST_GENRE_IDS[category];

      if (normCountry === WORLDWIDE_COUNTRY_CODE) {
        const [usChart, gbChart] = await Promise.all([
          fetchNativeTopChart('us', genreId, 30),
          category === 'featured' ? fetchNativeTopChart('gb', genreId, 16) : Promise.resolve([]),
        ]);
        const seen = new Set<string>();
        for (const item of [...usChart, ...gbChart]) {
          if (seen.has(item.feedUrl) || isBlockedPromoFeed(item.title, item.author)) continue;
          seen.add(item.feedUrl);
          finalResults.push(item);
          if (finalResults.length >= 24) break;
        }
      } else if (normCountry === 'hu') {
        const fallbackTerms = category !== 'featured' ? DISCOVER_QUERIES_HU[category] || [] : [];

        // Fetch chart and category fallback terms in parallel so category switches complete in one round trip
        const [chartItems, fallbackBatches] = await Promise.all([
          fetchNativeTopChart('hu', genreId, 38),
          fallbackTerms.length > 0
            ? Promise.all(
                fallbackTerms.map((t) =>
                  nativeGetJson<{ results?: Record<string, unknown>[] }>(
                    `https://itunes.apple.com/search?media=podcast&entity=podcast&country=hu&lang=hu_hu&limit=15&term=${encodeURIComponent(t)}`,
                    6500
                  )
                    .then((d) => d.results || [])
                    .catch(() => [])
                )
              )
            : Promise.resolve([] as Record<string, unknown>[][]),
        ]);

        const mergedCandidates = mapItunesItems([
          ...chartItems.map((c) => ({
            collectionId: c.id,
            collectionName: c.title,
            artistName: c.author,
            feedUrl: c.feedUrl,
            artworkUrl600: c.artworkUrl,
            genres: c.genres,
            trackCount: c.trackCount,
            releaseDate: c.releaseDate,
          })),
          ...fallbackBatches.flat(),
        ]);

        let huResults = await filterHungarianNative(chartItems, true);
        if (category !== 'featured' && huResults.length < 12 && mergedCandidates.length > chartItems.length) {
          const extraHu = await filterHungarianNative(
            mapItunesItems(fallbackBatches.flat()),
            true
          );
          const existing = new Set(huResults.map((x) => x.feedUrl));
          for (const item of extraHu) {
            if (!existing.has(item.feedUrl)) {
              huResults.push(item);
              existing.add(item.feedUrl);
            }
          }
          huResults = huResults.slice(0, 24);
        }
        finalResults = huResults;
      } else {
        const chartItems = (await fetchNativeTopChart(normCountry, genreId, 38)).filter(
          (item) => !isBlockedPromoFeed(item.title, item.author)
        );
        finalResults = (await prioritizeCountryNative(chartItems, normCountry)).slice(0, 24);
      }
    }

    if (finalResults.length > 0) {
      saveDiscoverCache(cacheKey, finalResults);
    }
    return finalResults;
  })();

  inflightDiscover.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflightDiscover.delete(cacheKey);
  }
}

export async function searchPodcasts(
  q: string,
  country = WORLDWIDE_COUNTRY_CODE
): Promise<PodcastSearchResult[]> {
  const normCountry = normalizeCountryCode(country);

  if (!isNativeApp()) {
    const res = await fetch(
      `/api/podcasts/search?q=${encodeURIComponent(q)}&country=${encodeURIComponent(normCountry)}`
    );
    const data = await parseJsonSafe<{ results?: PodcastSearchResult[]; error?: string }>(
      res,
      'Search service is currently unavailable.'
    );
    if (!res.ok || data.error) throw new Error(data.error || 'Search error');
    return data.results || [];
  }

  if (normCountry === WORLDWIDE_COUNTRY_CODE) {
    const [usBatch, gbBatch] = await Promise.all([
      nativeGetJson<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/search?media=podcast&entity=podcast&country=us&limit=25&term=${encodeURIComponent(q)}`,
        7000
      )
        .then((d) => d.results || [])
        .catch(() => []),
      nativeGetJson<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/search?media=podcast&entity=podcast&country=gb&limit=10&term=${encodeURIComponent(q)}`,
        7000
      )
        .then((d) => d.results || [])
        .catch(() => []),
    ]);
    return mapItunesItems([...usBatch, ...gbBatch])
      .filter((item) => !isBlockedPromoFeed(item.title, item.author))
      .slice(0, 28);
  }

  if (normCountry === 'hu') {
    const [huBatch, huHintBatch, intlBatch] = await Promise.all([
      nativeGetJson<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/search?media=podcast&entity=podcast&country=hu&lang=hu_hu&limit=25&term=${encodeURIComponent(q)}`,
        7000
      )
        .then((d) => d.results || [])
        .catch(() => []),
      q.toLowerCase().includes('magyar')
        ? Promise.resolve([])
        : nativeGetJson<{ results?: Record<string, unknown>[] }>(
            `https://itunes.apple.com/search?media=podcast&entity=podcast&country=hu&lang=hu_hu&limit=15&term=${encodeURIComponent(`${q} magyar`)}`,
            7000
          )
            .then((d) => d.results || [])
            .catch(() => []),
      nativeGetJson<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/search?media=podcast&entity=podcast&country=us&limit=20&term=${encodeURIComponent(q)}`,
        7000
      )
        .then((d) => d.results || [])
        .catch(() => []),
    ]);

    const merged = mapItunesItems([...huBatch, ...huHintBatch, ...intlBatch]).filter(
      (item) => !isBlockedPromoFeed(item.title, item.author)
    );

    const slice = merged.slice(0, 28);
    const huFlags = slice.map((item) =>
      !looksForeignScript(`${item.title} ${item.author}`) &&
      hasStrongHungarianSignal(`${item.title} ${item.author}`, item.feedUrl)
    );

    await withDeadline(
      Promise.all(
        slice.map(async (item, idx) => {
          if (huFlags[idx] || looksForeignScript(`${item.title} ${item.author}`)) return;
          huFlags[idx] = await isHungarianNativeItem(item);
        })
      ),
      1800,
      undefined
    );

    const scored = slice.map((item, index) => ({ item, isHu: huFlags[index], index }));
    scored.sort((a, b) => {
      if (a.isHu !== b.isHu) return a.isHu ? -1 : 1;
      return a.index - b.index;
    });

    return scored.map((s) => s.item).slice(0, 28);
  }

  const itunesLang = COUNTRY_METADATA[normCountry]?.itunesLang;
  const langParam = itunesLang ? `&lang=${encodeURIComponent(itunesLang)}` : '';
  const [countryBatch, intlBatch] = await Promise.all([
    nativeGetJson<{ results?: Record<string, unknown>[] }>(
      `https://itunes.apple.com/search?media=podcast&entity=podcast&country=${encodeURIComponent(normCountry)}${langParam}&limit=25&term=${encodeURIComponent(q)}`,
      7000
    )
      .then((d) => d.results || [])
      .catch(() => []),
    normCountry === 'us'
      ? Promise.resolve([])
      : nativeGetJson<{ results?: Record<string, unknown>[] }>(
          `https://itunes.apple.com/search?media=podcast&entity=podcast&country=us&limit=12&term=${encodeURIComponent(q)}`,
          7000
        )
          .then((d) => d.results || [])
          .catch(() => []),
  ]);

  const countryItems = mapItunesItems(countryBatch).filter(
    (item) => !isBlockedPromoFeed(item.title, item.author)
  );
  const prioritized = await prioritizeCountryNative(countryItems, normCountry);
  const seen = new Set(prioritized.map((x) => x.feedUrl));
  const intlItems = mapItunesItems(intlBatch).filter(
    (item) => !isBlockedPromoFeed(item.title, item.author) && !seen.has(item.feedUrl)
  );
  return [...prioritized, ...intlItems].slice(0, 28);
}

export async function downloadNativeAudioBlob(audioUrl: string): Promise<Blob> {
  const res = await CapacitorHttp.get({
    url: audioUrl,
    responseType: 'blob',
    headers: {
      'User-Agent': 'EarfulPodcast/1.0 (Mobile)',
    },
    connectTimeout: 15000,
    readTimeout: 120000,
  });

  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Audio download failed (HTTP ${res.status}).`);
  }

  const contentTypeHeader =
    res.headers?.['Content-Type'] || res.headers?.['content-type'] || 'audio/mpeg';
  const mimeType = String(contentTypeHeader).split(';')[0].trim() || 'audio/mpeg';

  if (res.data instanceof Blob) {
    return res.data;
  }

  if (typeof res.data === 'string') {
    const cleanB64 = res.data.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    const binary = atob(cleanB64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  }

  throw new Error('Unsupported audio file format.');
}

export interface ParsedFeedDto {
  feedUrl: string;
  title: string;
  author: string;
  description: string;
  artworkUrl: string;
  websiteUrl: string;
  language: string;
  categories: string[];
  episodes: Omit<PodcastEpisode, 'feedUrl' | 'podcastTitle' | 'categories'>[];
}

function extractNextNativeFeedUrl(channel: Record<string, unknown>, baseUrl: string): string | null {
  const candidates = [channel['atom:link'], channel.link];
  for (const node of candidates) {
    if (!node) continue;
    const arr = Array.isArray(node) ? node : [node];
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const rel = String(obj['@_rel'] || '').toLowerCase().trim();
      const href = String(obj['@_href'] || '').trim();
      if (rel === 'next' && href) {
        try {
          const resolved = new URL(href, baseUrl);
          if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
            return resolved.toString();
          }
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function parseNativeChannelEpisodes(
  channel: Record<string, unknown>,
  feedUrl: string,
  channelArtworkUrl: string
) {
  const rawItems = channel.item || channel.entry || [];
  const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

  return itemsArray
    .map((item: Record<string, unknown>, idx: number) => {
      const enclosure = item.enclosure as
        | Record<string, unknown>
        | Record<string, unknown>[]
        | undefined;
      const encObj = Array.isArray(enclosure) ? enclosure[0] : enclosure;
      let audioUrl = String(encObj?.['@_url'] || '');
      if (!audioUrl && item['media:content']) {
        const mc = Array.isArray(item['media:content'])
          ? item['media:content'][0]
          : item['media:content'];
        if (mc && typeof mc === 'object') {
          audioUrl = String((mc as Record<string, unknown>)['@_url'] || '');
        }
      }

      const fileSizeBytes = Number(encObj?.['@_length'] || 0) || 0;
      const epTitle = cleanHtmlText(extractText(item.title)) || `Episode #${idx + 1}`;
      const epDesc = cleanHtmlText(
        extractText(
          item['content:encoded'] || item['itunes:summary'] || item.description || item.summary
        ),
        true
      );
      const pubDate = extractText(item.pubDate || item.published || item.updated);
      const durationSec = parseDuration(item['itunes:duration']);
      const guid = extractText(item.guid) || audioUrl || `${feedUrl}#${idx}`;

      let epArtwork = channelArtworkUrl;
      const epImg = item['itunes:image'] as Record<string, unknown> | undefined;
      if (epImg && typeof epImg === 'object' && epImg['@_href']) {
        epArtwork = String(epImg['@_href']);
      }

      return {
        id: guid,
        title: epTitle,
        description: epDesc.slice(0, 2400),
        audioUrl,
        pubDate,
        durationSec,
        fileSizeBytes,
        artworkUrl: epArtwork,
      };
    })
    .filter((ep) => ep.audioUrl && ep.audioUrl.startsWith('http'));
}

const feedResultCache = new Map<string, { dto: ParsedFeedDto; fetchedAt: number }>();
const inflightFeedRequests = new Map<string, Promise<ParsedFeedDto>>();

export async function fetchPodcastFeed(feedUrl: string, forceRefresh = false): Promise<ParsedFeedDto> {
  if (!forceRefresh) {
    const cached = feedResultCache.get(feedUrl);
    if (cached && Date.now() - cached.fetchedAt < FEED_CACHE_TTL_MS) {
      return cached.dto;
    }
  }

  const existing = inflightFeedRequests.get(feedUrl);
  if (existing) return existing;

  const task = (async (): Promise<ParsedFeedDto> => {
    let dto: ParsedFeedDto;

    if (!isNativeApp()) {
      const res = await fetch(`/api/podcasts/feed?url=${encodeURIComponent(feedUrl)}`);
      const data = await parseJsonSafe<ParsedFeedDto & { error?: string }>(
        res,
        'Failed to load podcast channel data.'
      );
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to load podcast channel.');
      }
      dto = data as ParsedFeedDto;
    } else {
      const xmlText = await nativeGetText(feedUrl, 16000);
      const parsed = xmlParser.parse(xmlText);
      const channel = parsed?.rss?.channel || parsed?.feed;
      if (!channel) {
        throw new Error('No valid RSS podcast feed found at this URL.');
      }

      const title = cleanHtmlText(extractText(channel.title)) || 'Unknown Podcast';
      const author =
        cleanHtmlText(extractText(channel['itunes:author'] || channel.author || channel['dc:creator'])) ||
        'Unknown Creator';
      const description = cleanHtmlText(
        extractText(channel['itunes:summary'] || channel.description || channel.subtitle)
      );

      let artworkUrl = '';
      const itunesImg = channel['itunes:image'];
      if (itunesImg) {
        if (Array.isArray(itunesImg)) {
          artworkUrl = String(itunesImg[0]?.['@_href'] || '');
        } else if (typeof itunesImg === 'object') {
          artworkUrl = String(itunesImg['@_href'] || '');
        }
      }
      if (!artworkUrl && channel.image) {
        artworkUrl = extractText(channel.image.url || channel.image);
      }

      const websiteUrl = extractText(channel.link);
      const language = extractText(channel.language) || 'en';
      const categories = extractCategories(channel);

      const allEpisodes: ParsedFeedDto['episodes'] = [];
      const seenIds = new Set<string>();
      const appendEpisodes = (batch: ParsedFeedDto['episodes']) => {
        let added = 0;
        for (const ep of batch) {
          if (!seenIds.has(ep.id)) {
            seenIds.add(ep.id);
            allEpisodes.push(ep);
            added++;
          }
        }
        return added;
      };

      appendEpisodes(parseNativeChannelEpisodes(channel as Record<string, unknown>, feedUrl, artworkUrl));

      const visitedUrls = new Set<string>([feedUrl]);
      let nextUrl = extractNextNativeFeedUrl(channel as Record<string, unknown>, feedUrl);
      let pageCount = 1;

      while (nextUrl && !visitedUrls.has(nextUrl) && pageCount < 30) {
        visitedUrls.add(nextUrl);
        pageCount++;
        try {
          const nextXml = await nativeGetText(nextUrl, 12000);
          const nextParsed = xmlParser.parse(nextXml);
          const nextChannel = nextParsed?.rss?.channel || nextParsed?.feed;
          if (!nextChannel) break;
          const added = appendEpisodes(
            parseNativeChannelEpisodes(nextChannel as Record<string, unknown>, feedUrl, artworkUrl)
          );
          if (added === 0) break;
          nextUrl = extractNextNativeFeedUrl(nextChannel as Record<string, unknown>, nextUrl);
        } catch {
          break;
        }
      }

      dto = {
        feedUrl,
        title,
        author,
        description: description.slice(0, 800),
        artworkUrl,
        websiteUrl,
        language,
        categories,
        episodes: allEpisodes,
      };
    }

    feedResultCache.set(feedUrl, { dto, fetchedAt: Date.now() });
    return dto;
  })();

  inflightFeedRequests.set(feedUrl, task);
  try {
    return await task;
  } finally {
    inflightFeedRequests.delete(feedUrl);
  }
}
