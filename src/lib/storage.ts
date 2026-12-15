import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type CustomPlaylistFolder,
  type DownloadedEpisodeMeta,
  type PlaybackProgress,
  type PodcastChannel,
  type PodcastEpisode,
} from '../types/podcast';
import { cleanHtmlText, hasEncodedTextArtifacts } from './textDecode';

const CACHE_SANITIZED_KEY = 'earful_cache_sanitized_v1';

function isCacheAlreadySanitized(): boolean {
  try {
    return localStorage.getItem(CACHE_SANITIZED_KEY) === '1';
  } catch {
    return false;
  }
}

function markCacheSanitized() {
  try {
    localStorage.setItem(CACHE_SANITIZED_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

function cleanFieldIfNeeded(value: string, preserveLines: boolean): string {
  return hasEncodedTextArtifacts(value) ? cleanHtmlText(value, preserveLines) : value;
}

function sanitizeChannel(channel: PodcastChannel): { item: PodcastChannel; changed: boolean } {
  const title = cleanFieldIfNeeded(channel.title || '', false);
  const author = cleanFieldIfNeeded(channel.author || '', false);
  const description = cleanFieldIfNeeded(channel.description || '', false);
  if (title === channel.title && author === channel.author && description === channel.description) {
    return { item: channel, changed: false };
  }
  return { item: { ...channel, title, author, description }, changed: true };
}

function sanitizeEpisode(ep: PodcastEpisode): { item: PodcastEpisode; changed: boolean } {
  const title = cleanFieldIfNeeded(ep.title || '', false);
  const podcastTitle = cleanFieldIfNeeded(ep.podcastTitle || '', false);
  const description = cleanFieldIfNeeded(ep.description || '', true);
  if (
    title === ep.title &&
    podcastTitle === ep.podcastTitle &&
    description === ep.description
  ) {
    return { item: ep, changed: false };
  }
  return { item: { ...ep, title, podcastTitle, description }, changed: true };
}

function sanitizeDownloadMeta(meta: DownloadedEpisodeMeta): {
  item: DownloadedEpisodeMeta;
  changed: boolean;
} {
  const title = cleanFieldIfNeeded(meta.title || '', false);
  const podcastTitle = cleanFieldIfNeeded(meta.podcastTitle || '', false);
  if (title === meta.title && podcastTitle === meta.podcastTitle) {
    return { item: meta, changed: false };
  }
  return { item: { ...meta, title, podcastTitle }, changed: true };
}

export function sortByPubDateDesc<T extends { pubDate?: string }>(items: T[]): T[] {
  if (items.length <= 1) return items;
  return items
    .map((item) => ({
      item,
      ts: item.pubDate ? Date.parse(item.pubDate) || 0 : 0,
    }))
    .sort((a, b) => b.ts - a.ts)
    .map((entry) => entry.item);
}

interface AudioBlobRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  savedAt: number;
}

interface EarfulDB extends DBSchema {
  subscriptions: {
    key: string;
    value: PodcastChannel;
  };
  episodes: {
    key: string;
    value: PodcastEpisode;
    indexes: { byFeed: string };
  };
  audioBlobs: {
    key: string;
    value: AudioBlobRecord;
  };
  downloadsMeta: {
    key: string;
    value: DownloadedEpisodeMeta;
  };
  progress: {
    key: string;
    value: PlaybackProgress;
  };
  customFolders: {
    key: string;
    value: CustomPlaylistFolder;
  };
  kv: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<EarfulDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<EarfulDB>('earful-podcast-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('subscriptions')) {
          db.createObjectStore('subscriptions', { keyPath: 'feedUrl' });
        }
        if (!db.objectStoreNames.contains('episodes')) {
          const epStore = db.createObjectStore('episodes', { keyPath: 'id' });
          epStore.createIndex('byFeed', 'feedUrl');
        }
        if (!db.objectStoreNames.contains('audioBlobs')) {
          db.createObjectStore('audioBlobs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('downloadsMeta')) {
          db.createObjectStore('downloadsMeta', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'episodeId' });
        }
        if (!db.objectStoreNames.contains('customFolders')) {
          db.createObjectStore('customFolders', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllSubscriptions(): Promise<PodcastChannel[]> {
  const db = await getDb();
  const list = await db.getAll('subscriptions');
  if (isCacheAlreadySanitized()) {
    return list.sort((a, b) => b.subscribedAt - a.subscribedAt);
  }
  const dirty: PodcastChannel[] = [];
  const cleaned = list.map((sub) => {
    const res = sanitizeChannel(sub);
    if (res.changed) dirty.push(res.item);
    return res.item;
  });
  if (dirty.length > 0) {
    const tx = db.transaction('subscriptions', 'readwrite');
    void Promise.all(dirty.map((item) => tx.store.put(item)))
      .then(() => tx.done)
      .catch(() => {});
  }
  return cleaned.sort((a, b) => b.subscribedAt - a.subscribedAt);
}

export async function saveSubscription(channel: PodcastChannel): Promise<void> {
  const db = await getDb();
  await db.put('subscriptions', sanitizeChannel(channel).item);
}

export async function removeSubscription(feedUrl: string): Promise<void> {
  const db = await getDb();
  await db.delete('subscriptions', feedUrl);
}

export async function saveEpisodesForChannel(episodes: PodcastEpisode[]): Promise<void> {
  if (episodes.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('episodes', 'readwrite');
  for (const ep of episodes) {
    void tx.store.put(sanitizeEpisode(ep).item);
  }
  await tx.done;
}

export async function getEpisodesByFeed(feedUrl: string): Promise<PodcastEpisode[]> {
  const db = await getDb();
  const list = await db.getAllFromIndex('episodes', 'byFeed', feedUrl);
  if (isCacheAlreadySanitized()) {
    return sortByPubDateDesc(list);
  }
  const dirty: PodcastEpisode[] = [];
  const cleaned = list.map((ep) => {
    const res = sanitizeEpisode(ep);
    if (res.changed) dirty.push(res.item);
    return res.item;
  });
  if (dirty.length > 0) {
    const tx = db.transaction('episodes', 'readwrite');
    for (const item of dirty) {
      void tx.store.put(item);
    }
    void tx.done.catch(() => {});
  }
  return sortByPubDateDesc(cleaned);
}

export async function getAllCachedEpisodes(): Promise<PodcastEpisode[]> {
  const db = await getDb();
  const list = await db.getAll('episodes');
  if (isCacheAlreadySanitized()) {
    return sortByPubDateDesc(list);
  }
  const dirty: PodcastEpisode[] = [];
  const cleaned = list.map((ep) => {
    const res = sanitizeEpisode(ep);
    if (res.changed) dirty.push(res.item);
    return res.item;
  });
  if (dirty.length > 0) {
    const tx = db.transaction('episodes', 'readwrite');
    for (const item of dirty) {
      void tx.store.put(item);
    }
    void tx.done.then(markCacheSanitized).catch(() => {});
  } else {
    markCacheSanitized();
  }
  return sortByPubDateDesc(cleaned);
}

export async function saveOfflineAudio(
  meta: DownloadedEpisodeMeta,
  blob: Blob
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['audioBlobs', 'downloadsMeta'], 'readwrite');
  await tx.objectStore('audioBlobs').put({
    id: meta.id,
    blob,
    mimeType: blob.type || 'audio/mpeg',
    sizeBytes: blob.size,
    savedAt: Date.now(),
  });
  await tx.objectStore('downloadsMeta').put({
    ...sanitizeDownloadMeta(meta).item,
    sizeBytes: blob.size,
  });
  await tx.done;
}

export async function getOfflineAudioBlob(episodeId: string): Promise<Blob | null> {
  const db = await getDb();
  const rec = await db.get('audioBlobs', episodeId);
  return rec ? rec.blob : null;
}

export async function getAllDownloadsMeta(): Promise<DownloadedEpisodeMeta[]> {
  const db = await getDb();
  const list = await db.getAll('downloadsMeta');
  if (isCacheAlreadySanitized()) {
    return list.sort((a, b) => b.downloadedAt - a.downloadedAt);
  }
  const dirty: DownloadedEpisodeMeta[] = [];
  const cleaned = list.map((meta) => {
    const res = sanitizeDownloadMeta(meta);
    if (res.changed) dirty.push(res.item);
    return res.item;
  });
  if (dirty.length > 0) {
    const tx = db.transaction('downloadsMeta', 'readwrite');
    void Promise.all(dirty.map((item) => tx.store.put(item)))
      .then(() => tx.done)
      .catch(() => {});
  }
  return cleaned.sort((a, b) => b.downloadedAt - a.downloadedAt);
}

export async function updateDownloadFolder(episodeId: string, folderId: string): Promise<void> {
  const db = await getDb();
  const existing = await db.get('downloadsMeta', episodeId);
  if (existing) {
    await db.put('downloadsMeta', { ...existing, folderId });
  }
}

export async function deleteOfflineAudio(episodeId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['audioBlobs', 'downloadsMeta'], 'readwrite');
  await tx.objectStore('audioBlobs').delete(episodeId);
  await tx.objectStore('downloadsMeta').delete(episodeId);
  await tx.done;
}

export async function clearAllOfflineAudio(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['audioBlobs', 'downloadsMeta'], 'readwrite');
  await tx.objectStore('audioBlobs').clear();
  await tx.objectStore('downloadsMeta').clear();
  await tx.done;
}

export async function getAllProgress(): Promise<Record<string, PlaybackProgress>> {
  const db = await getDb();
  const list = await db.getAll('progress');
  const map: Record<string, PlaybackProgress> = {};
  for (const item of list) {
    map[item.episodeId] = item;
  }
  return map;
}

export async function savePlaybackProgress(progress: PlaybackProgress): Promise<void> {
  const db = await getDb();
  await db.put('progress', progress);
}

export async function deletePlaybackProgress(episodeId: string): Promise<void> {
  const db = await getDb();
  await db.delete('progress', episodeId);
}

export async function deletePlaybackProgressBatch(episodeIds: string[]): Promise<void> {
  if (episodeIds.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('progress', 'readwrite');
  for (const id of episodeIds) {
    void tx.store.delete(id);
  }
  await tx.done;
}

export async function getAllCustomFolders(): Promise<CustomPlaylistFolder[]> {
  const db = await getDb();
  const list = await db.getAll('customFolders');
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveCustomFolder(folder: CustomPlaylistFolder): Promise<void> {
  const db = await getDb();
  await db.put('customFolders', folder);
}

export async function deleteCustomFolder(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('customFolders', id);
}

export async function getSavedQueue(): Promise<string[]> {
  const db = await getDb();
  const rec = await db.get('kv', 'playback_queue');
  return Array.isArray(rec?.value) ? (rec.value as string[]) : [];
}

export async function saveQueue(episodeIds: string[]): Promise<void> {
  const db = await getDb();
  await db.put('kv', { key: 'playback_queue', value: episodeIds });
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rec = await db.get('kv', 'app_settings');
  if (rec && rec.value && typeof rec.value === 'object') {
    return { ...DEFAULT_SETTINGS, ...(rec.value as Partial<AppSettings>) };
  }
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('kv', { key: 'app_settings', value: settings });
}
