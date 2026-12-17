import express from 'express';
import { XMLParser } from 'fast-xml-parser';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  COUNTRY_METADATA,
  normalizeCountryCode,
  WORLDWIDE_COUNTRY_CODE,
} from './src/lib/countries';
import { cleanHtmlText, decodeHtmlEntities, fixMojibake } from './src/lib/textDecode';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
  parseTagValue: false,
});

function isSafeExternalUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return null;
    }
    if (net.isIPv4(host)) {
      const parts = host.split('.').map(Number);
      if (
        parts[0] === 10 ||
        parts[0] === 127 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168)
      ) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}


function parseDuration(raw: unknown): number {
  if (!raw) return 0;
  const val = typeof raw === 'string' ? raw.trim() : String((raw as Record<string, unknown>)['#text'] ?? raw).trim();
  if (!val) return 0;
  if (/^\d+$/.test(val)) {
    return parseInt(val, 10);
  }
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
  const itunesCat = channel['itunes:category'];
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
  collect(itunesCat);
  collect(channel['category']);
  return Array.from(cats).slice(0, 6);
}

interface ParsedPodcastFeed {
  feedUrl: string;
  title: string;
  author: string;
  description: string;
  artworkUrl: string;
  websiteUrl: string;
  language: string;
  categories: string[];
  episodes: {
    id: string;
    title: string;
    description: string;
    audioUrl: string;
    pubDate: string;
    durationSec: number;
    fileSizeBytes: number;
    artworkUrl: string;
  }[];
}

function extractNextFeedUrl(channel: Record<string, unknown>, baseUrl: string): string | null {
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
          const resolved = new URL(href, baseUrl).toString();
          return isSafeExternalUrl(resolved) ? resolved : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function parseChannelEpisodes(
  channel: Record<string, unknown>,
  feedUrl: string,
  channelArtworkUrl: string
) {
  const rawItems = channel.item || channel.entry || [];
  const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

  return itemsArray
    .map((item: Record<string, unknown>, idx: number) => {
      const enclosure = item.enclosure as Record<string, unknown> | Record<string, unknown>[] | undefined;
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
        extractText(item['content:encoded'] || item['itunes:summary'] || item.description || item.summary),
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

async function fetchXmlDocument(url: string): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EarfulPodcast/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    if (!response.ok) {
      throw new Error(`RSS download failed (${response.status})`);
    }
    const xmlText = await response.text();
    const parsed = xmlParser.parse(xmlText);
    const channel = parsed?.rss?.channel || parsed?.feed;
    if (!channel) {
      throw new Error('No valid RSS podcast feed found at this URL.');
    }
    return channel as Record<string, unknown>;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAndParseFeed(feedUrl: string): Promise<ParsedPodcastFeed> {
  const safeUrl = isSafeExternalUrl(feedUrl);
  if (!safeUrl) {
    throw new Error('Invalid or disallowed RSS URL.');
  }

  const channel = await fetchXmlDocument(safeUrl.toString());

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
      artworkUrl = String((itunesImg[0] as Record<string, unknown> | undefined)?.['@_href'] || '');
    } else if (typeof itunesImg === 'object' && itunesImg !== null) {
      artworkUrl = String((itunesImg as Record<string, unknown>)['@_href'] || '');
    }
  }
  if (!artworkUrl && channel.image) {
    const imgObj = channel.image as Record<string, unknown>;
    artworkUrl = extractText(imgObj.url || imgObj);
  }

  const websiteUrl = extractText(channel.link);
  const language = extractText(channel.language) || 'en';
  const categories = extractCategories(channel);

  const allEpisodes: ParsedPodcastFeed['episodes'] = [];
  const seenIds = new Set<string>();
  const appendEpisodes = (batch: ParsedPodcastFeed['episodes']) => {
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

  appendEpisodes(parseChannelEpisodes(channel, feedUrl, artworkUrl));

  // Follow paginated RSS feeds (<atom:link rel="next" />) so 500+ episode feeds load completely
  const visitedUrls = new Set<string>([safeUrl.toString()]);
  let nextUrl = extractNextFeedUrl(channel, safeUrl.toString());
  let pageCount = 1;

  while (nextUrl && !visitedUrls.has(nextUrl) && pageCount < 30) {
    visitedUrls.add(nextUrl);
    pageCount++;
    try {
      const pageChannel = await fetchXmlDocument(nextUrl);
      const added = appendEpisodes(parseChannelEpisodes(pageChannel, feedUrl, artworkUrl));
      if (added === 0) break;
      nextUrl = extractNextFeedUrl(pageChannel, nextUrl);
    } catch {
      break;
    }
  }

  return {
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

const feedLangCache = new Map<string, string>();
const discoverServerCache = new Map<string, { results: SearchItemDto[]; fetchedAt: number }>();
const inflightDiscoverServer = new Map<string, Promise<SearchItemDto[]>>();
const SERVER_DISCOVER_TTL_MS = 10 * 60 * 1000;

async function detectFeedLanguage(feedUrl: string): Promise<string> {
  const cached = feedLangCache.get(feedUrl);
  if (cached !== undefined) return cached;

  const safeUrl = isSafeExternalUrl(feedUrl);
  if (!safeUrl) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1400);
  try {
    const res = await fetch(safeUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'EarfulPodcast/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
        Range: 'bytes=0-8191',
      },
    });
    if (!res.ok || !res.body) {
      feedLangCache.set(feedUrl, '');
      return '';
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let snippet = '';
    while (snippet.length < 8192) {
      const { done, value } = await reader.read();
      if (done) break;
      snippet += decoder.decode(value, { stream: true });
      if (snippet.includes('</language>') || snippet.includes('<item>') || snippet.includes('<entry>')) {
        break;
      }
    }
    reader.cancel().catch(() => {});

    const match = snippet.match(/<language[^>]*>\s*([^<\s]+)\s*<\/language>/i);
    const lang = match ? match[1].toLowerCase().trim() : '';
    feedLangCache.set(feedUrl, lang);
    return lang;
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

function withServerDeadline<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

function looksForeignScriptForHu(text: string): boolean {
  return /[łńśźżćęąěščřžůäößøåæğışçñ]/i.test(text);
}

function hasStrongHungarianSignal(text: string, feedUrl: string): boolean {
  if (looksForeignScriptForHu(text)) return false;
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

interface SearchItemDto {
  id: string;
  title: string;
  author: string;
  feedUrl: string;
  artworkUrl: string;
  genres: string[];
  trackCount: number;
  releaseDate?: string;
}

function mapItunesItems(rawItems: Record<string, unknown>[]): SearchItemDto[] {
  const seen = new Set<string>();
  const out: SearchItemDto[] = [];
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

function matchesLangList(rawLang: string, langs: string[]): boolean {
  if (!rawLang) return false;
  const clean = rawLang.toLowerCase().trim();
  const base = clean.split(/[-_]/)[0];
  return langs.some((target) => clean === target || base === target);
}

function hasCountryTld(feedUrl: string, countryCode: string): boolean {
  const meta = COUNTRY_METADATA[countryCode];
  if (!meta) return false;
  const lower = feedUrl.toLowerCase();
  return meta.tlds.some((tld) => new RegExp(`${tld.replace('.', '\\.')}(/|$)`).test(lower));
}

async function isHungarianItem(item: SearchItemDto): Promise<boolean> {
  const combined = `${item.title} ${item.author}`;
  if (looksForeignScriptForHu(combined)) return false;
  if (isBlockedPromoFeed(item.title, item.author)) return false;
  if (hasStrongHungarianSignal(combined, item.feedUrl)) return true;

  const lang = await detectFeedLanguage(item.feedUrl);
  if (lang) {
    return matchesLangList(lang, ['hu', 'hun']);
  }
  return false;
}

async function filterHungarianPodcasts(items: SearchItemDto[], requireRecent = false): Promise<SearchItemDto[]> {
  const prefiltered = items.filter((item) => {
    if (looksForeignScriptForHu(`${item.title} ${item.author}`)) return false;
    if (isBlockedPromoFeed(item.title, item.author)) return false;
    if (requireRecent && !isRecentPodcast(item.releaseDate, 180)) return false;
    return true;
  });
  const batch = prefiltered.slice(0, 42);

  const checks = await withServerDeadline(
    Promise.all(batch.map(async (item) => ((await isHungarianItem(item)) ? item : null))),
    2500,
    batch.map((item) =>
      hasStrongHungarianSignal(`${item.title} ${item.author}`, item.feedUrl) ? item : null
    )
  );

  return checks.filter((x): x is SearchItemDto => x !== null).slice(0, 24);
}

async function prioritizeCountryPodcasts(
  items: SearchItemDto[],
  countryCode: string
): Promise<SearchItemDto[]> {
  const meta = COUNTRY_METADATA[countryCode];
  if (!meta) return items;

  const slice = items.slice(0, 32);
  const scores: number[] = slice.map((item) => (hasCountryTld(item.feedUrl, countryCode) ? 2 : 0));

  await withServerDeadline(
    Promise.all(
      slice.map(async (item, idx) => {
        if (scores[idx] > 0) return;
        const lang = await detectFeedLanguage(item.feedUrl);
        if (lang && matchesLangList(lang, meta.langs)) {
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

async function fetchItunesTopChart(
  storeCountry: string,
  genreId?: number,
  limit = 40
): Promise<SearchItemDto[]> {
  const genreSeg = genreId ? `/genre=${genreId}` : '';
  const chartUrl = `https://itunes.apple.com/${encodeURIComponent(storeCountry)}/rss/toppodcasts/limit=${limit}${genreSeg}/json`;
  const chartRes = await fetch(chartUrl, {
    headers: { 'User-Agent': 'EarfulPodcast/1.0' },
  });
  if (!chartRes.ok) return [];
  const chartJson = (await chartRes.json()) as {
    feed?: { entry?: { id?: { attributes?: { 'im:id'?: string } } }[] };
  };
  const entries = chartJson.feed?.entry || [];
  const orderedIds = entries
    .map((e) => e?.id?.attributes?.['im:id'])
    .filter((id): id is string => Boolean(id));
  if (orderedIds.length === 0) return [];

  const lookupRes = await fetch(
    `https://itunes.apple.com/lookup?id=${orderedIds.join(',')}&country=${encodeURIComponent(storeCountry)}`,
    { headers: { 'User-Agent': 'EarfulPodcast/1.0' } }
  );
  if (!lookupRes.ok) return [];
  const lookupJson = (await lookupRes.json()) as { results?: Record<string, unknown>[] };
  const mapped = mapItunesItems(lookupJson.results || []);
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  mapped.sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
  return mapped;
}

async function fetchItunesSearch(
  term: string,
  country: string,
  limit = 25
): Promise<Record<string, unknown>[]> {
  const lang = COUNTRY_METADATA[country]?.itunesLang;
  const langParam = lang ? `&lang=${encodeURIComponent(lang)}` : '';
  const url = `https://itunes.apple.com/search?media=podcast&entity=podcast&country=${encodeURIComponent(country)}${langParam}&limit=${limit}&term=${encodeURIComponent(term)}`;
  const upstream = await fetch(url, {
    headers: { 'User-Agent': 'EarfulPodcast/1.0' },
  });
  if (!upstream.ok) {
    throw new Error('Podcast search service is unavailable.');
  }
  const data = (await upstream.json()) as { results?: Record<string, unknown>[] };
  return data.results || [];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Country-aware podcast search (Worldwide or selected country first)
  app.get('/api/podcasts/search', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const country = normalizeCountryCode(String(req.query.country || WORLDWIDE_COUNTRY_CODE));
      if (!q) {
        return res.json({ results: [] });
      }

      if (country === WORLDWIDE_COUNTRY_CODE) {
        const [usBatch, gbBatch] = await Promise.all([
          fetchItunesSearch(q, 'us', 25).catch(() => []),
          fetchItunesSearch(q, 'gb', 10).catch(() => []),
        ]);
        const results = mapItunesItems([...usBatch, ...gbBatch])
          .filter((item) => !isBlockedPromoFeed(item.title, item.author))
          .slice(0, 28);
        return res.json({ results });
      }

      if (country === 'hu') {
        const [huBatch, huHintBatch, intlBatch] = await Promise.all([
          fetchItunesSearch(q, 'hu', 25).catch(() => []),
          q.toLowerCase().includes('magyar')
            ? Promise.resolve([])
            : fetchItunesSearch(`${q} magyar`, 'hu', 15).catch(() => []),
          fetchItunesSearch(q, 'us', 18).catch(() => []),
        ]);

        const merged = mapItunesItems([...huBatch, ...huHintBatch, ...intlBatch]).filter(
          (item) => !isBlockedPromoFeed(item.title, item.author)
        );

        const scored = await Promise.all(
          merged.slice(0, 36).map(async (item, index) => {
            const isHu = await isHungarianItem(item);
            return { item, isHu, index };
          })
        );

        scored.sort((a, b) => {
          if (a.isHu !== b.isHu) return a.isHu ? -1 : 1;
          return a.index - b.index;
        });

        return res.json({ results: scored.map((s) => s.item).slice(0, 28) });
      }

      const [countryBatch, intlBatch] = await Promise.all([
        fetchItunesSearch(q, country, 25).catch(() => []),
        country === 'us'
          ? Promise.resolve([])
          : fetchItunesSearch(q, 'us', 12).catch(() => []),
      ]);

      const countryItems = mapItunesItems(countryBatch).filter(
        (item) => !isBlockedPromoFeed(item.title, item.author)
      );
      const prioritizedCountry = await prioritizeCountryPodcasts(countryItems, country);
      const seen = new Set(prioritizedCountry.map((x) => x.feedUrl));
      const intlItems = mapItunesItems(intlBatch).filter(
        (item) => !isBlockedPromoFeed(item.title, item.author) && !seen.has(item.feedUrl)
      );

      return res.json({ results: [...prioritizedCountry, ...intlItems].slice(0, 28) });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Search error' });
    }
  });

  // Discover popular podcasts worldwide or for a selected country
  app.get('/api/podcasts/discover', async (req, res) => {
    try {
      const category = String(req.query.category || 'featured');
      const country = normalizeCountryCode(String(req.query.country || WORLDWIDE_COUNTRY_CODE));
      const cacheKey = `${country}:${category}`;

      const cached = discoverServerCache.get(cacheKey);
      if (cached && Date.now() - cached.fetchedAt < SERVER_DISCOVER_TTL_MS) {
        return res.json({ results: cached.results });
      }

      let task = inflightDiscoverServer.get(cacheKey);
      if (!task) {
        task = (async () => {
          const genreId = PODCAST_GENRE_IDS[category];
          let finalResults: SearchItemDto[] = [];

          if (country === WORLDWIDE_COUNTRY_CODE) {
            const [usChart, gbChart] = await Promise.all([
              fetchItunesTopChart('us', genreId, 30).catch(() => []),
              category === 'featured'
                ? fetchItunesTopChart('gb', genreId, 16).catch(() => [])
                : Promise.resolve([] as SearchItemDto[]),
            ]);
            const seen = new Set<string>();
            for (const item of [...usChart, ...gbChart]) {
              if (seen.has(item.feedUrl) || isBlockedPromoFeed(item.title, item.author)) continue;
              seen.add(item.feedUrl);
              finalResults.push(item);
              if (finalResults.length >= 24) break;
            }
          } else if (country === 'hu') {
            const fallbackTerms = category !== 'featured' ? DISCOVER_QUERIES_HU[category] || [] : [];
            const [chartItems, fallbackBatches] = await Promise.all([
              fetchItunesTopChart('hu', genreId, 38).catch(() => []),
              fallbackTerms.length > 0
                ? Promise.all(
                    fallbackTerms.map((t) => fetchItunesSearch(t, 'hu', 15).catch(() => []))
                  )
                : Promise.resolve([] as Record<string, unknown>[][]),
            ]);

            let huResults = await filterHungarianPodcasts(chartItems, true);

            if (category !== 'featured' && huResults.length < 12 && fallbackBatches.length > 0) {
              const searchMapped = mapItunesItems(fallbackBatches.flat());
              const extraHu = await filterHungarianPodcasts(searchMapped, true);
              const existingFeeds = new Set(huResults.map((x) => x.feedUrl));
              for (const item of extraHu) {
                if (!existingFeeds.has(item.feedUrl)) {
                  huResults.push(item);
                  existingFeeds.add(item.feedUrl);
                }
              }
              huResults = huResults.slice(0, 24);
            }
            finalResults = huResults;
          } else {
            const chartItems = (await fetchItunesTopChart(country, genreId, 38).catch(() => [])).filter(
              (item) => !isBlockedPromoFeed(item.title, item.author)
            );
            finalResults = (await prioritizeCountryPodcasts(chartItems, country)).slice(0, 24);
          }

          if (finalResults.length > 0) {
            discoverServerCache.set(cacheKey, { results: finalResults, fetchedAt: Date.now() });
          }
          return finalResults;
        })();

        inflightDiscoverServer.set(cacheKey, task);
      }

      try {
        const results = await task;
        return res.json({ results });
      } finally {
        inflightDiscoverServer.delete(cacheKey);
      }
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Discovery error' });
    }
  });

  // Parse RSS feed URL
  app.get('/api/podcasts/feed', async (req, res) => {
    try {
      const feedUrl = String(req.query.url || '').trim();
      if (!feedUrl) {
        return res.status(400).json({ error: 'Missing RSS URL.' });
      }
      const parsedFeed = await fetchAndParseFeed(feedUrl);
      return res.json(parsedFeed);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to parse podcast RSS feed.',
      });
    }
  });

  // Proxy remote podcast audio with Range support & 2MB windowing for Cloud Run streaming
  app.get('/api/audio-proxy', async (req, res) => {
    const targetUrl = String(req.query.url || '').trim();
    const safeUrl = isSafeExternalUrl(targetUrl);
    if (!safeUrl) {
      return res.status(400).json({ error: 'Invalid audio file URL.' });
    }

    const controller = new AbortController();
    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
      controller.abort();
    });
    res.on('error', () => {
      clientClosed = true;
      controller.abort();
    });

    try {
      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
        Accept: 'audio/*,*/*;q=0.8',
      };

      const rawRange = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
      if (rawRange) {
        const openMatch = rawRange.match(/^bytes=(\d+)-$/);
        if (openMatch) {
          const start = Number(openMatch[1]);
          const end = start + 2 * 1024 * 1024 - 1; // 2 MiB window
          headers.Range = `bytes=${start}-${end}`;
        } else {
          headers.Range = rawRange;
        }
      }

      const upstream = await fetch(safeUrl.toString(), {
        headers,
        signal: controller.signal,
        redirect: 'follow',
      });
      if (!upstream.ok && upstream.status !== 206) {
        return res.status(upstream.status).json({ error: 'Audio file is unavailable.' });
      }

      res.status(upstream.status);
      let contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      if (contentType.includes('octet-stream')) {
        contentType = 'audio/mpeg';
      }
      res.setHeader('Content-Type', contentType);

      const forwardHeaders = ['content-length', 'content-range', 'accept-ranges'];
      for (const h of forwardHeaders) {
        const val = upstream.headers.get(h);
        if (val) res.setHeader(h, val);
      }
      if (!upstream.headers.get('accept-ranges')) {
        res.setHeader('Accept-Ranges', 'bytes');
      }
      res.setHeader('Cache-Control', 'public, max-age=86400');

      if (!upstream.body) {
        return res.end();
      }
      const reader = upstream.body.getReader();

      while (!clientClosed) {
        const { done, value } = await reader.read();
        if (done || clientClosed) break;
        if (value && !res.destroyed) {
          const ok = res.write(value);
          if (!ok && !clientClosed && !res.destroyed) {
            await new Promise<void>((resolve) => {
              const onDrain = () => {
                cleanup();
                resolve();
              };
              const onClose = () => {
                cleanup();
                resolve();
              };
              const cleanup = () => {
                res.off('drain', onDrain);
                res.off('close', onClose);
              };
              res.once('drain', onDrain);
              res.once('close', onClose);
            });
          }
        }
      }
      reader.cancel().catch(() => {});
      if (!res.destroyed && !res.writableEnded) {
        res.end();
      }
      return;
    } catch (err) {
      if (clientClosed) {
        if (!res.destroyed && !res.writableEnded) res.end();
        return;
      }
      if (!res.headersSent) {
        return res.status(502).json({
          error: err instanceof Error ? err.message : 'Audio proxy error',
        });
      }
      if (!res.destroyed && !res.writableEnded) {
        res.end();
      }
      return;
    }
  });

  // Serve build scripts & docs for in-app preview & download
  app.get('/api/project-file/:filename', (req, res) => {
    const allowed: Record<string, string> = {
      'build.sh': 'build.sh',
      'build-ios.sh': 'build-ios.sh',
      'SETUP_ANDROID_DEV.md': 'SETUP_ANDROID_DEV.md',
      'SETUP_IOS_DEV.md': 'SETUP_IOS_DEV.md',
      'capacitor.config.ts': 'capacitor.config.ts',
    };
    const fileKey = req.params.filename;
    const relPath = allowed[fileKey];
    if (!relPath) {
      return res.status(404).json({ error: 'File not found.' });
    }
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File has not been generated yet.' });
    }
    const content = fs.readFileSync(fullPath, 'utf-8');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(content);
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          } else if (filePath.endsWith(`${path.sep}sw.js`) || filePath.endsWith(`${path.sep}registerSW.js`)) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Earful podcast szerver fut: http://localhost:${PORT}`);
  });
}

startServer();
