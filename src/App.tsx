import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BatteryCharging,
  Compass,
  HardDrive,
  Library,
  ListMusic,
  Settings,
  WifiOff,
  X,
} from 'lucide-react';
import { ChannelDetailView } from './components/ChannelDetailView';
import { DiscoverView } from './components/DiscoverView';
import { EpisodeDetailModal } from './components/EpisodeDetailModal';
import { LibraryView } from './components/LibraryView';
import { FullPlayerModal, MiniPlayerBar } from './components/PlayerComponents';
import { PlaylistsView } from './components/PlaylistsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  checkBatteryOptimizationExempt,
  checkStoragePermission,
  exitNativeApp,
  getNativeSystemLanguage,
  hasSeenBatteryPrompt,
  hasSeenStoragePrompt,
  isNativeAndroidApp,
  isNativeApp,
  markBatteryPromptSeen,
  markStoragePromptSeen,
  requestBatteryOptimizationExempt,
  requestStoragePermission,
  saveNativeDownloadFile,
  setNativeBackgroundPlayback,
} from './lib/androidNative';
import { classifyEpisodeToFolder } from './lib/categorizer';
import {
  detectNavigatorLanguage,
  getTranslations,
  I18nProvider,
  resolveAppLanguage,
} from './lib/i18n';
import { exportSubscriptionsToOpml, parseOpmlXml } from './lib/opml';
import { downloadNativeAudioBlob, fetchPodcastFeed } from './lib/podcastApi';
import {
  setPlaybackClock,
  setPlaybackClockDuration,
  setPlaybackClockTime,
} from './lib/playbackStore';
import {
  clearAllOfflineAudio,
  deleteCustomFolder,
  deleteOfflineAudio,
  deletePlaybackProgress,
  deletePlaybackProgressBatch,
  getAllCachedEpisodes,
  getAllCustomFolders,
  getAllDownloadsMeta,
  getAllProgress,
  getAllSubscriptions,
  getEpisodesByFeed,
  getOfflineAudioBlob,
  getSavedQueue,
  getSettings,
  removeSubscription,
  saveCustomFolder,
  saveEpisodesForChannel,
  saveOfflineAudio,
  savePlaybackProgress,
  saveQueue,
  saveSettings,
  saveSubscription,
  sortByPubDateDesc,
  updateDownloadFolder,
} from './lib/storage';
import { applyThemeSettings } from './lib/theme';
import {
  DEFAULT_SETTINGS,
  type AppLanguage,
  type AppSettings,
  type CustomPlaylistFolder,
  type DownloadedEpisodeMeta,
  type PlaybackProgress,
  type PodcastChannel,
  type PodcastEpisode,
  type PodcastSearchResult,
} from './types/podcast';

type ActiveTab = 'discover' | 'library' | 'playlists' | 'settings';

const LAST_SYNC_STORAGE_KEY = 'earful_last_auto_sync_v1';
const SPEED_CYCLE_ORDER = [1.0, 1.25, 1.5, 1.75, 2.0, 0.75];

function readSavedLastSyncAt(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<ActiveTab>('discover');
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [systemLang, setSystemLang] = useState<AppLanguage>(() => detectNavigatorLanguage());
  const effectiveLanguage = useMemo(
    () => resolveAppLanguage(settings.language, systemLang),
    [settings.language, systemLang]
  );
  const t = useMemo(() => getTranslations(effectiveLanguage), [effectiveLanguage]);
  const [subscriptions, setSubscriptions] = useState<PodcastChannel[]>([]);
  const [cachedEpisodes, setCachedEpisodes] = useState<PodcastEpisode[]>([]);
  const [downloads, setDownloads] = useState<DownloadedEpisodeMeta[]>([]);
  const [customFolders, setCustomFolders] = useState<CustomPlaylistFolder[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, PlaybackProgress>>({});
  const [queueIds, setQueueIds] = useState<string[]>([]);

  // Channel & episode inspection state
  const [selectedChannel, setSelectedChannel] = useState<PodcastChannel | null>(null);
  const [selectedChannelEpisodes, setSelectedChannelEpisodes] = useState<PodcastEpisode[]>([]);
  const [inspectedEpisode, setInspectedEpisode] = useState<PodcastEpisode | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const refreshingAllRef = useRef(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(() => readSavedLastSyncAt());

  // Download progress state
  const [downloadingIds, setDownloadingIds] = useState<Record<string, number>>({});

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const ignoreTimeUpdateUntilRef = useRef<number>(0);
  const removedEpisodeGuardRef = useRef<string | null>(null);
  const lastNativePlaybackRef = useRef<{
    active: boolean;
    playing: boolean;
    episodeId: string | null;
  }>({
    active: false,
    playing: false,
    episodeId: null,
  });
  const [currentEpisode, setCurrentEpisode] = useState<PodcastEpisode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOfflineSource, setIsOfflineSource] = useState(false);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);

  // Sleep timer state
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sleepEndOfEpisode, setSleepEndOfEpisode] = useState(false);
  const [sleepTimerVersion, setSleepTimerVersion] = useState(0);
  const sleepRemainingRef = useRef<number | null>(null);
  const sleepDeadlineMsRef = useRef<number | null>(null);
  const syncSleepCountdownRef = useRef<() => void>(() => {});

  // Toast notification
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'error' } | null>(null);

  // Battery optimization & storage permissions state
  const [batteryExemptStatus, setBatteryExemptStatus] = useState<'granted' | 'denied' | 'web'>('web');
  const [showBatteryPrompt, setShowBatteryPrompt] = useState(false);
  const [storagePermStatus, setStoragePermStatus] = useState<'granted' | 'denied' | 'web'>('web');
  const [showStoragePrompt, setShowStoragePrompt] = useState(false);

  // Android back navigation & exit confirmation state
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const tabHistoryRef = useRef<ActiveTab[]>([]);
  const lastRootBackAtRef = useRef<number>(0);

  const navigateToTab = useCallback(
    (nextTab: ActiveTab) => {
      setSelectedChannel(null);
      setActiveTab((prev) => {
        if (prev !== nextTab) {
          tabHistoryRef.current = [...tabHistoryRef.current.slice(-9), prev];
        }
        return nextTab;
      });
    },
    []
  );

  const showToast = useCallback((message: string, type: 'info' | 'error' = 'info') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshBatteryStatus = useCallback(async () => {
    const status = await checkBatteryOptimizationExempt();
    setBatteryExemptStatus(status);
    return status;
  }, []);

  const refreshStorageStatus = useCallback(async () => {
    const status = await checkStoragePermission();
    setStoragePermStatus(status);
    return status;
  }, []);

  const refreshSystemLanguage = useCallback(async () => {
    const navLang = detectNavigatorLanguage();
    if (isNativeApp()) {
      const nativeLang = await getNativeSystemLanguage();
      setSystemLang(nativeLang ?? navLang);
    } else {
      setSystemLang(navLang);
    }
  }, []);

  useEffect(() => {
    refreshSystemLanguage();
    Promise.all([refreshStorageStatus(), refreshBatteryStatus()]).then(
      ([storageStatus, batteryStatus]) => {
        if (!hasSeenStoragePrompt() && storageStatus !== 'granted') {
          setShowStoragePrompt(true);
        } else if (!hasSeenBatteryPrompt() && batteryStatus !== 'granted') {
          setShowBatteryPrompt(true);
        }
      }
    );

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshSystemLanguage();
        refreshBatteryStatus();
        refreshStorageStatus();
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('languagechange', refreshSystemLanguage);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('languagechange', refreshSystemLanguage);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [refreshSystemLanguage, refreshBatteryStatus, refreshStorageStatus]);

  const maybeShowBatteryPromptAfterStorage = useCallback(async () => {
    if (!hasSeenBatteryPrompt()) {
      const bStatus = await refreshBatteryStatus();
      if (bStatus !== 'granted') {
        setShowBatteryPrompt(true);
      }
    }
  }, [refreshBatteryStatus]);

  const handleRequestStoragePermission = useCallback(async () => {
    setShowStoragePrompt(false);
    const res = await requestStoragePermission();
    setStoragePermStatus(res);
    if (res === 'granted') {
      showToast(t.toastStorageGranted);
    } else {
      showToast(t.toastStorageDeniedLater, 'error');
    }
    maybeShowBatteryPromptAfterStorage();
  }, [maybeShowBatteryPromptAfterStorage, showToast, t]);

  const handleDismissStoragePrompt = useCallback(() => {
    markStoragePromptSeen();
    setShowStoragePrompt(false);
    maybeShowBatteryPromptAfterStorage();
  }, [maybeShowBatteryPromptAfterStorage]);

  const handleRequestBatteryExempt = useCallback(async () => {
    setShowBatteryPrompt(false);
    const nativeRequested = await requestBatteryOptimizationExempt();
    const updated = await refreshBatteryStatus();
    if (nativeRequested) {
      showToast(t.toastBatterySettingsOpened);
    } else if (!isNativeApp() && updated === 'granted') {
      showToast(t.toastBackgroundPrefSaved);
    }
  }, [refreshBatteryStatus, showToast, t]);

  const handleDismissBatteryPrompt = useCallback(() => {
    markBatteryPromptSeen();
    setShowBatteryPrompt(false);
  }, []);

  // Initial Hydrate from IndexedDB
  useEffect(() => {
    (async () => {
      const [loadedSettings, subs, eps, dls, folders, prog, q] = await Promise.all([
        getSettings(),
        getAllSubscriptions(),
        getAllCachedEpisodes(),
        getAllDownloadsMeta(),
        getAllCustomFolders(),
        getAllProgress(),
        getSavedQueue(),
      ]);
      setSettings(loadedSettings);
      applyThemeSettings(loadedSettings, resolveAppLanguage(loadedSettings.language, systemLang));
      setSubscriptions(subs);
      setCachedEpisodes(eps);
      setDownloads(dls);
      setCustomFolders(folders);
      setProgressMap(prog);
      setQueueIds(q);
      setHydrated(true);
    })();
  }, []);

  // Apply theme & live playback rate whenever settings or resolved language change
  useEffect(() => {
    applyThemeSettings(settings, effectiveLanguage);
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings, effectiveLanguage]);

  const handleUpdateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);

  const handleChangeDiscoverCountry = useCallback(
    (countryCode: string) => {
      handleUpdateSettings({ discoverCountry: countryCode });
    },
    [handleUpdateSettings]
  );

  const handleCycleSpeed = useCallback(() => {
    const currentIdx = SPEED_CYCLE_ORDER.findIndex(
      (s) => Math.abs(s - settings.playbackSpeed) < 0.05
    );
    const nextSpeed =
      currentIdx >= 0
        ? SPEED_CYCLE_ORDER[(currentIdx + 1) % SPEED_CYCLE_ORDER.length]
        : 1.25;
    handleUpdateSettings({ playbackSpeed: nextSpeed });
  }, [settings.playbackSpeed, handleUpdateSettings]);

  const downloadedIds = useMemo(() => new Set(downloads.map((d) => d.id)), [downloads]);
  const subscribedUrls = useMemo(
    () => new Set(subscriptions.map((s) => s.feedUrl)),
    [subscriptions]
  );

  const totalDownloadBytes = useMemo(
    () => downloads.reduce((acc, d) => acc + (d.sizeBytes || 0), 0),
    [downloads]
  );

  const episodeLookup = useMemo(() => {
    const map = new Map<string, PodcastEpisode>();
    for (const ep of cachedEpisodes) map.set(ep.id, ep);
    for (const ep of selectedChannelEpisodes) map.set(ep.id, ep);
    for (const dl of downloads) {
      if (!map.has(dl.id)) {
        map.set(dl.id, {
          id: dl.id,
          feedUrl: dl.feedUrl,
          podcastTitle: dl.podcastTitle,
          title: dl.title,
          description: dl.description,
          audioUrl: dl.audioUrl,
          pubDate: dl.pubDate,
          durationSec: dl.durationSec,
          fileSizeBytes: dl.sizeBytes,
          artworkUrl: dl.artworkUrl,
          categories: dl.categories,
        });
      }
    }
    if (currentEpisode) map.set(currentEpisode.id, currentEpisode);
    return map;
  }, [cachedEpisodes, selectedChannelEpisodes, downloads, currentEpisode]);

  const queueEpisodes = useMemo(
    () =>
      queueIds
        .map((id) => episodeLookup.get(id))
        .filter((e): e is PodcastEpisode => Boolean(e)),
    [queueIds, episodeLookup]
  );

  const recentEpisodes = useMemo(() => {
    const filtered = cachedEpisodes.filter((ep) => subscribedUrls.has(ep.feedUrl));
    return sortByPubDateDesc(filtered).slice(0, 120);
  }, [cachedEpisodes, subscribedUrls]);

  const inProgressEpisodes = useMemo(() => {
    const items: { ep: PodcastEpisode; updatedAt: number }[] = [];
    for (const prog of Object.values(progressMap)) {
      if (!prog || prog.completed) continue;
      if (prog.positionSec > 0 || prog.updatedAt > 0) {
        const ep = episodeLookup.get(prog.episodeId);
        if (ep) {
          items.push({ ep, updatedAt: prog.updatedAt || 0 });
        }
      }
    }
    items.sort((a, b) => b.updatedAt - a.updatedAt);
    return items.map((x) => x.ep);
  }, [episodeLookup, progressMap]);

  const upsertCachedFeedEpisodesInState = useCallback(
    (feedUrl: string, feedEpisodes: PodcastEpisode[]) => {
      setCachedEpisodes((prev) => {
        const others = prev.filter((ep) => ep.feedUrl !== feedUrl);
        return sortByPubDateDesc([...feedEpisodes, ...others]);
      });
    },
    []
  );

  // Fetch & Parse RSS Feed
  const fetchFeed = useCallback(
    async (
      feedUrl: string,
      forceRefresh = false
    ): Promise<{ channel: PodcastChannel; episodes: PodcastEpisode[] }> => {
      const data = await fetchPodcastFeed(feedUrl, forceRefresh);

      const existingSub = subscriptions.find((s) => s.feedUrl === feedUrl);
      const channel: PodcastChannel = {
        feedUrl,
        title: data.title,
        author: data.author,
        description: data.description,
        artworkUrl: data.artworkUrl,
        websiteUrl: data.websiteUrl || '',
        language: data.language || 'en',
        categories: data.categories || [],
        subscribedAt: existingSub?.subscribedAt || Date.now(),
        autoDownload: existingSub?.autoDownload ?? settings.autoDownloadNew,
      };

      const episodes: PodcastEpisode[] = (data.episodes || []).map((ep) => ({
        id: String(ep.id),
        feedUrl,
        podcastTitle: channel.title,
        title: String(ep.title),
        description: String(ep.description || ''),
        audioUrl: String(ep.audioUrl),
        pubDate: String(ep.pubDate || ''),
        durationSec: Number(ep.durationSec || 0),
        fileSizeBytes: Number(ep.fileSizeBytes || 0),
        artworkUrl: String(ep.artworkUrl || channel.artworkUrl || ''),
        categories: channel.categories,
      }));

      return { channel, episodes };
    },
    [subscriptions, settings.autoDownloadNew]
  );

  const handleOpenChannelFeed = useCallback(
    async (feedUrl: string, preview?: PodcastSearchResult, forceRefresh = false) => {
      const existingSub = subscriptions.find((s) => s.feedUrl === feedUrl);
      if (existingSub) {
        setSelectedChannel(existingSub);
      } else if (preview) {
        setSelectedChannel({
          feedUrl,
          title: preview.title,
          author: preview.author,
          description: '',
          artworkUrl: preview.artworkUrl,
          websiteUrl: '',
          language: 'en',
          categories: preview.genres,
          subscribedAt: Date.now(),
          autoDownload: settings.autoDownloadNew,
        });
      } else {
        setSelectedChannel({
          feedUrl,
          title: t.channelLoading,
          author: '',
          description: '',
          artworkUrl: '',
          websiteUrl: '',
          language: 'en',
          categories: [],
          subscribedAt: Date.now(),
          autoDownload: false,
        });
      }

      const memLocalEps = cachedEpisodes.filter((ep) => ep.feedUrl === feedUrl);
      const localEps = memLocalEps.length > 0 ? memLocalEps : await getEpisodesByFeed(feedUrl);
      setSelectedChannelEpisodes(localEps);

      if (!isOnline) {
        if (localEps.length === 0) {
          showToast(t.toastOfflineNotCached, 'error');
        }
        return;
      }

      setLoadingFeed(true);
      try {
        const { channel, episodes } = await fetchFeed(feedUrl, forceRefresh);
        const localMap = new Map(localEps.map((e) => [e.id, e]));
        const changedEps = episodes.filter((ep) => {
          const old = localMap.get(ep.id);
          return (
            !old ||
            old.title !== ep.title ||
            old.description !== ep.description ||
            old.durationSec !== ep.durationSec ||
            old.audioUrl !== ep.audioUrl ||
            old.pubDate !== ep.pubDate
          );
        });
        const listChanged = changedEps.length > 0 || localEps.length !== episodes.length;

        if (
          !existingSub ||
          existingSub.title !== channel.title ||
          existingSub.author !== channel.author ||
          existingSub.description !== channel.description ||
          existingSub.artworkUrl !== channel.artworkUrl
        ) {
          setSelectedChannel(channel);
        }
        if (listChanged || !subscribedUrls.has(feedUrl)) {
          setSelectedChannelEpisodes(episodes);
        }

        if (subscribedUrls.has(feedUrl)) {
          const subChanged =
            !existingSub ||
            existingSub.title !== channel.title ||
            existingSub.author !== channel.author ||
            existingSub.description !== channel.description ||
            existingSub.artworkUrl !== channel.artworkUrl;
          if (subChanged || changedEps.length > 0) {
            await Promise.all([
              subChanged ? saveSubscription(channel) : Promise.resolve(),
              changedEps.length > 0 ? saveEpisodesForChannel(changedEps) : Promise.resolve(),
            ]);
          }
          if (subChanged) {
            setSubscriptions((prev) => {
              const exists = prev.some((s) => s.feedUrl === channel.feedUrl);
              const next = exists
                ? prev.map((s) => (s.feedUrl === channel.feedUrl ? channel : s))
                : [channel, ...prev];
              return next.sort((a, b) => b.subscribedAt - a.subscribedAt);
            });
          }
          if (listChanged) {
            upsertCachedFeedEpisodesInState(feedUrl, episodes);
          }
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.loadingError, 'error');
        if (!existingSub && !preview) setSelectedChannel(null);
      } finally {
        setLoadingFeed(false);
      }
    },
    [
      subscriptions,
      cachedEpisodes,
      settings.autoDownloadNew,
      isOnline,
      fetchFeed,
      subscribedUrls,
      upsertCachedFeedEpisodesInState,
      showToast,
      t,
    ]
  );

  const handleDownloadEpisode = useCallback(
    async (ep: PodcastEpisode) => {
      if (downloadedIds.has(ep.id) || downloadingIds[ep.id] !== undefined) return;

      if (settings.wifiOnlyDownload) {
        const conn = (navigator as unknown as { connection?: { type?: string } }).connection;
        if (conn?.type && conn.type !== 'wifi' && conn.type !== 'ethernet') {
          showToast(t.toastWifiOnlyError, 'error');
          return;
        }
      }

      setDownloadingIds((prev) => ({ ...prev, [ep.id]: 1 }));
      try {
        let blob: Blob;
        let totalBytes = 0;

        if (isNativeApp()) {
          setDownloadingIds((prev) => ({ ...prev, [ep.id]: 25 }));
          blob = await downloadNativeAudioBlob(ep.audioUrl);
          totalBytes = blob.size;
          setDownloadingIds((prev) => ({ ...prev, [ep.id]: 95 }));
        } else {
          const proxyUrl = `/api/audio-proxy?url=${encodeURIComponent(ep.audioUrl)}`;
          const CHUNK_SIZE = 2 * 1024 * 1024;
          const firstRes = await fetch(proxyUrl, {
            headers: { Range: `bytes=0-${CHUNK_SIZE - 1}` },
          });
          if (!firstRes.ok && firstRes.status !== 206) {
            throw new Error(t.toastDownloadFailed);
          }

          const mimeType = firstRes.headers.get('content-type') || 'audio/mpeg';
          const parts: BlobPart[] = [];
          const firstBuf = await firstRes.arrayBuffer();
          parts.push(firstBuf);

          totalBytes = firstBuf.byteLength;
          const contentRange = firstRes.headers.get('content-range');
          const totalMatch = contentRange?.match(/\/(\d+)$/);
          if (firstRes.status === 206 && totalMatch) {
            const totalSize = Number(totalMatch[1]);
            let offset = firstBuf.byteLength;
            setDownloadingIds((prev) => ({
              ...prev,
              [ep.id]: Math.min(99, Math.round((offset / totalSize) * 100)),
            }));

            while (offset < totalSize) {
              const end = Math.min(totalSize - 1, offset + CHUNK_SIZE - 1);
              const chunkRes = await fetch(proxyUrl, {
                headers: { Range: `bytes=${offset}-${end}` },
              });
              if (!chunkRes.ok && chunkRes.status !== 206) {
                throw new Error(t.toastDownloadChunkError);
              }
              const chunkBuf = await chunkRes.arrayBuffer();
              if (chunkBuf.byteLength === 0) break;
              parts.push(chunkBuf);
              offset += chunkBuf.byteLength;
              totalBytes = offset;
              setDownloadingIds((prev) => ({
                ...prev,
                [ep.id]: Math.min(99, Math.round((offset / totalSize) * 100)),
              }));
            }
          }

          blob = new Blob(parts, { type: mimeType });
        }

        const folderId = classifyEpisodeToFolder(ep.categories, ep.podcastTitle, ep.title);
        await saveOfflineAudio(
          {
            id: ep.id,
            feedUrl: ep.feedUrl,
            podcastTitle: ep.podcastTitle,
            title: ep.title,
            description: ep.description,
            audioUrl: ep.audioUrl,
            pubDate: ep.pubDate,
            durationSec: ep.durationSec,
            artworkUrl: ep.artworkUrl,
            categories: ep.categories,
            sizeBytes: blob.size || totalBytes,
            downloadedAt: Date.now(),
            folderId,
          },
          blob
        );

        const updatedDownloads = await getAllDownloadsMeta();
        setDownloads(updatedDownloads);
        showToast(t.toastOfflineSaved(ep.title));
        if (
          settings.notifyDownloadComplete &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          new Notification(t.toastDownloadCompleteNotifTitle, {
            body: `${ep.podcastTitle}: ${ep.title}`,
            icon: '/pwa-192x192.png',
          });
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.toastDownloadError, 'error');
      } finally {
        setDownloadingIds((prev) => {
          const copy = { ...prev };
          delete copy[ep.id];
          return copy;
        });
      }
    },
    [downloadedIds, downloadingIds, settings.wifiOnlyDownload, settings.notifyDownloadComplete, showToast, t]
  );

  const handleToggleSubscribe = useCallback(
    async (channel: PodcastChannel, episodes: PodcastEpisode[]) => {
      if (subscribedUrls.has(channel.feedUrl)) {
        await removeSubscription(channel.feedUrl);
        setSubscriptions((prev) => prev.filter((s) => s.feedUrl !== channel.feedUrl));
        showToast(t.toastUnsubscribed(channel.title));
      } else {
        const subChannel = { ...channel, subscribedAt: Date.now() };
        await Promise.all([
          saveSubscription(subChannel),
          episodes.length > 0 ? saveEpisodesForChannel(episodes) : Promise.resolve(),
        ]);
        setSubscriptions((prev) =>
          [subChannel, ...prev.filter((s) => s.feedUrl !== subChannel.feedUrl)].sort(
            (a, b) => b.subscribedAt - a.subscribedAt
          )
        );
        if (episodes.length > 0) {
          upsertCachedFeedEpisodesInState(subChannel.feedUrl, episodes);
        }
        if (lastSyncAt === null) {
          const now = Date.now();
          setLastSyncAt(now);
          try {
            localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
          } catch {
            // ignore
          }
        }
        showToast(t.toastSubscribed(channel.title));
      }
    },
    [subscribedUrls, lastSyncAt, upsertCachedFeedEpisodesInState, showToast, t]
  );

  const handleQuickSubscribe = useCallback(
    async (item: PodcastSearchResult) => {
      try {
        const { channel, episodes } = await fetchFeed(item.feedUrl);
        await Promise.all([
          saveSubscription(channel),
          saveEpisodesForChannel(episodes),
        ]);
        setSubscriptions((prev) =>
          [channel, ...prev.filter((s) => s.feedUrl !== channel.feedUrl)].sort(
            (a, b) => b.subscribedAt - a.subscribedAt
          )
        );
        upsertCachedFeedEpisodesInState(channel.feedUrl, episodes);
        if (lastSyncAt === null) {
          const now = Date.now();
          setLastSyncAt(now);
          try {
            localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
          } catch {
            // ignore
          }
        }
        showToast(t.toastSubscribed(channel.title));
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.toastSubscribeFailed, 'error');
      }
    },
    [fetchFeed, lastSyncAt, upsertCachedFeedEpisodesInState, showToast, t]
  );

  const handleRefreshAll = useCallback(
    async (silent?: boolean | unknown) => {
      const isSilent = silent === true;
      if (!isOnline || subscriptions.length === 0 || refreshingAllRef.current) return;
      refreshingAllRef.current = true;
      setRefreshingAll(true);
      let newCount = 0;
      const updatedFeeds = new Map<string, PodcastEpisode[]>();
      try {
        const CONCURRENCY = 3;
        for (let i = 0; i < subscriptions.length; i += CONCURRENCY) {
          const chunk = subscriptions.slice(i, i + CONCURRENCY);
          await Promise.all(
            chunk.map(async (sub) => {
              try {
                const existing = await getEpisodesByFeed(sub.feedUrl);
                const existingMap = new Map(existing.map((e) => [e.id, e]));
                const { channel, episodes } = await fetchFeed(sub.feedUrl, !isSilent);
                const changedEps = episodes.filter((ep) => {
                  const old = existingMap.get(ep.id);
                  return (
                    !old ||
                    old.title !== ep.title ||
                    old.description !== ep.description ||
                    old.durationSec !== ep.durationSec ||
                    old.audioUrl !== ep.audioUrl ||
                    old.pubDate !== ep.pubDate
                  );
                });
                const subChanged =
                  channel.title !== sub.title ||
                  channel.author !== sub.author ||
                  channel.description !== sub.description ||
                  channel.artworkUrl !== sub.artworkUrl;
                await Promise.all([
                  subChanged
                    ? saveSubscription({
                        ...channel,
                        subscribedAt: sub.subscribedAt,
                        autoDownload: sub.autoDownload,
                      })
                    : Promise.resolve(),
                  changedEps.length > 0 ? saveEpisodesForChannel(changedEps) : Promise.resolve(),
                ]);

                const fresh = episodes.filter((e) => !existingMap.has(e.id));
                newCount += fresh.length;
                if (changedEps.length > 0) {
                  updatedFeeds.set(sub.feedUrl, episodes);
                }
                if (sub.autoDownload && fresh.length > 0) {
                  await handleDownloadEpisode(fresh[0]);
                }
              } catch {
                // continue refreshing other channels
              }
            })
          );
        }
        if (updatedFeeds.size > 0) {
          setSubscriptions(await getAllSubscriptions());
          setCachedEpisodes((prev) => {
            const untouched = prev.filter((ep) => !updatedFeeds.has(ep.feedUrl));
            const merged = [...untouched];
            for (const eps of updatedFeeds.values()) {
              merged.push(...eps);
            }
            return sortByPubDateDesc(merged);
          });
        }

        const now = Date.now();
        setLastSyncAt(now);
        try {
          localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
        } catch {
          // ignore storage quota errors
        }

        if (!isSilent || newCount > 0) {
          showToast(newCount > 0 ? t.toastNewEpisodesArrived(newCount) : t.toastAllChannelsUpToDate);
        }
      } finally {
        refreshingAllRef.current = false;
        setRefreshingAll(false);
      }
    },
    [isOnline, subscriptions, fetchFeed, handleDownloadEpisode, showToast, t]
  );

  // Automatic fresh-episodes background sync every N hours (default 6h, 1-24h configurable)
  useEffect(() => {
    if (!hydrated || !isOnline || subscriptions.length === 0) return;

    const hours = Math.min(24, Math.max(1, settings.refreshIntervalHours || 6));
    const intervalMs = hours * 3600_000;

    const maybeSync = () => {
      if (document.hidden || refreshingAllRef.current) return;
      const elapsed = Date.now() - (lastSyncAt || 0);
      if (!lastSyncAt || elapsed >= intervalMs) {
        handleRefreshAll(true);
      }
    };

    // Defer startup background sync slightly so initial UI & Discover load at full speed
    const initialTimer = window.setTimeout(maybeSync, 2500);
    const timer = window.setInterval(maybeSync, 5 * 60_000);
    const onVisible = () => {
      if (!document.hidden) maybeSync();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    hydrated,
    isOnline,
    subscriptions.length,
    lastSyncAt,
    settings.refreshIntervalHours,
    handleRefreshAll,
  ]);

  // Audio playback core
  const playEpisode = useCallback(
    async (ep: PodcastEpisode, startFromBeginning = false) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (removedEpisodeGuardRef.current === ep.id) {
        removedEpisodeGuardRef.current = null;
      }

      if (currentEpisode?.id === ep.id) {
        if (startFromBeginning) {
          ignoreTimeUpdateUntilRef.current = Date.now() + 1000;
          if (audio.readyState >= 1) {
            pendingSeekRef.current = null;
            audio.currentTime = 0;
          } else {
            pendingSeekRef.current = 0;
          }
          setPlaybackClockTime(0);
          const resetProg: PlaybackProgress = {
            episodeId: ep.id,
            positionSec: 0,
            durationSec:
              (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
              ep.durationSec,
            completed: false,
            updatedAt: Date.now(),
          };
          savePlaybackProgress(resetProg).catch(() => {});
          setProgressMap((prev) => ({ ...prev, [ep.id]: resetProg }));
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (err) {
            if ((err as Error)?.name !== 'AbortError') {
              showToast(t.toastPlaybackError, 'error');
            }
          }
          return;
        }

        if (audio.paused) {
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (err) {
            if ((err as Error)?.name !== 'AbortError') {
              showToast(t.toastPlaybackError, 'error');
            }
          }
        } else {
          audio.pause();
          setIsPlaying(false);
        }
        return;
      }

      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }

      const isDownloaded = downloadedIds.has(ep.id);
      if (!isDownloaded && !isOnline) {
        showToast(t.toastNotDownloadedOffline, 'error');
        return;
      }

      let primarySrc = '';
      let fallbackSrc = '';

      if (isDownloaded) {
        const offlineBlob = await getOfflineAudioBlob(ep.id);
        if (offlineBlob) {
          primarySrc = URL.createObjectURL(offlineBlob);
          activeObjectUrlRef.current = primarySrc;
          setIsOfflineSource(true);
        } else if (!isOnline) {
          showToast(t.toastOfflineAudioMissing, 'error');
          return;
        }
      }

      if (!primarySrc) {
        setIsOfflineSource(false);
        if (isNativeApp()) {
          primarySrc = ep.audioUrl;
        } else {
          const proxySrc = `/api/audio-proxy?url=${encodeURIComponent(ep.audioUrl)}`;
          if (ep.audioUrl.startsWith('https://')) {
            primarySrc = ep.audioUrl;
            fallbackSrc = proxySrc;
          } else {
            primarySrc = proxySrc;
          }
        }
      }

      setCurrentEpisode(ep);

      // Persist episode metadata & mark initial progress immediately so unfinished list stays accurate
      saveEpisodesForChannel([ep])
        .then(() =>
          setCachedEpisodes((prev) => (prev.some((x) => x.id === ep.id) ? prev : [ep, ...prev]))
        )
        .catch(() => {});

      const existingProg = progressMap[ep.id];
      const resumeAt =
        !startFromBeginning &&
        existingProg &&
        !existingProg.completed &&
        existingProg.positionSec > 5 &&
        (!ep.durationSec || existingProg.positionSec < ep.durationSec - 15)
          ? existingProg.positionSec
          : 0;

      pendingSeekRef.current = resumeAt > 0 ? resumeAt : null;
      setPlaybackClock(resumeAt, existingProg?.durationSec || ep.durationSec || 0);

      const initialProg: PlaybackProgress = {
        episodeId: ep.id,
        positionSec: existingProg?.completed || startFromBeginning ? 0 : resumeAt,
        durationSec: existingProg?.durationSec || ep.durationSec,
        completed: false,
        updatedAt: Date.now(),
      };
      savePlaybackProgress(initialProg).catch(() => {});
      setProgressMap((prev) => ({ ...prev, [ep.id]: initialProg }));

      audio.src = primarySrc;
      audio.playbackRate = settings.playbackSpeed;
      audio.volume = 1;

      const onLoadedMeta = () => {
        const pending = pendingSeekRef.current;
        pendingSeekRef.current = null;
        if (pending !== null && pending >= 0) {
          audio.currentTime = pending;
        }
        audio.playbackRate = settings.playbackSpeed;
        audio.removeEventListener('loadedmetadata', onLoadedMeta);
      };
      audio.addEventListener('loadedmetadata', onLoadedMeta);

      try {
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        if (fallbackSrc) {
          try {
            audio.src = fallbackSrc;
            audio.playbackRate = settings.playbackSpeed;
            await audio.play();
            setIsPlaying(true);
            return;
          } catch (fallbackErr) {
            if ((fallbackErr as Error)?.name === 'AbortError') return;
            console.error('Audio playback fallback error:', fallbackErr);
          }
        } else {
          console.error('Audio playback error:', err);
        }
        setIsPlaying(false);
        showToast(t.toastPlaybackError, 'error');
      }
    },
    [currentEpisode, downloadedIds, isOnline, settings.playbackSpeed, progressMap, showToast, t]
  );

  const handleRestartEpisode = useCallback(
    (ep: PodcastEpisode) => {
      playEpisode(ep, true);
      showToast(t.toastRestartedEpisode);
    },
    [playEpisode, showToast, t]
  );

  const handleRemoveInProgress = useCallback(
    (episodeId: string) => {
      removedEpisodeGuardRef.current = episodeId;
      deletePlaybackProgress(episodeId).catch(() => {});
      setProgressMap((prev) => {
        if (!(episodeId in prev)) return prev;
        const next = { ...prev };
        delete next[episodeId];
        return next;
      });

      if (currentEpisode?.id === episodeId) {
        const audio = audioRef.current;
        pendingSeekRef.current = null;
        ignoreTimeUpdateUntilRef.current = 0;
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        if (activeObjectUrlRef.current) {
          URL.revokeObjectURL(activeObjectUrlRef.current);
          activeObjectUrlRef.current = null;
        }
        setIsPlaying(false);
        setCurrentEpisode(null);
        setPlaybackClock(0, 0);
        setFullPlayerOpen(false);
      }

      showToast(t.toastRemovedFromContinue);
    },
    [currentEpisode, showToast, t]
  );

  const handleClearAllInProgress = useCallback(() => {
    const idsToRemove: string[] = [];
    for (const [id, prog] of Object.entries(progressMap)) {
      if (prog && !prog.completed && (prog.positionSec > 0 || prog.updatedAt > 0)) {
        idsToRemove.push(id);
      }
    }
    if (idsToRemove.length === 0) return;

    const idSet = new Set(idsToRemove);
    if (currentEpisode && idSet.has(currentEpisode.id)) {
      removedEpisodeGuardRef.current = currentEpisode.id;
      const audio = audioRef.current;
      pendingSeekRef.current = null;
      ignoreTimeUpdateUntilRef.current = 0;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
      setIsPlaying(false);
      setCurrentEpisode(null);
      setPlaybackClock(0, 0);
      setFullPlayerOpen(false);
    }

    deletePlaybackProgressBatch(idsToRemove).catch(() => {});
    setProgressMap((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of idsToRemove) {
        if (id in next) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    showToast(t.toastClearedContinueListening);
  }, [progressMap, currentEpisode, showToast, t]);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentEpisode) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentEpisode]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const rawDur =
        (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
        currentEpisode?.durationSec ||
        0;
      const clamped = Math.max(0, rawDur > 0 ? Math.min(rawDur, timeSec) : timeSec);
      const target = clamped <= 1.5 ? 0 : clamped;

      ignoreTimeUpdateUntilRef.current = Date.now() + 1000;
      if (audio.readyState >= 1) {
        pendingSeekRef.current = null;
        try {
          audio.currentTime = target;
        } catch {
          pendingSeekRef.current = target;
        }
      } else {
        pendingSeekRef.current = target;
      }
      setPlaybackClockTime(target);

      if (currentEpisode && (target === 0 || audio.paused)) {
        const rec: PlaybackProgress = {
          episodeId: currentEpisode.id,
          positionSec: target,
          durationSec: rawDur || currentEpisode.durationSec,
          completed: rawDur > 0 && target >= rawDur - 10,
          updatedAt: Date.now(),
        };
        savePlaybackProgress(rec).catch(() => {});
        setProgressMap((prev) => ({ ...prev, [currentEpisode.id]: rec }));
      }
    },
    [currentEpisode]
  );

  const handleSkip = useCallback(
    (deltaSec: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const rawDur =
        (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
        currentEpisode?.durationSec ||
        0;
      const next = Math.max(0, rawDur > 0 ? Math.min(rawDur, audio.currentTime + deltaSec) : audio.currentTime + deltaSec);
      handleSeek(next);
    },
    [currentEpisode, handleSeek]
  );

  const playNextInQueue = useCallback(() => {
    if (!currentEpisode || queueIds.length === 0) return false;
    const idx = queueIds.indexOf(currentEpisode.id);
    const nextId = idx >= 0 ? queueIds[idx + 1] : queueIds[0];
    if (!nextId) return false;
    const nextEp = episodeLookup.get(nextId);
    if (!nextEp) return false;
    playEpisode(nextEp);
    return true;
  }, [currentEpisode, queueIds, episodeLookup, playEpisode]);

  // Audio event listeners & battery-friendly progress persistence
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let lastSavedAt = 0;
    let lastDisplayedSec = -1;
    let lastKnownDuration = -1;

    const persistProgressNow = (force = false) => {
      if (!currentEpisode || removedEpisodeGuardRef.current === currentEpisode.id) return;
      const pos = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      const saveInterval = document.hidden ? 30000 : 12000;
      if (!force && Date.now() - lastSavedAt < saveInterval) return;
      lastSavedAt = Date.now();
      const rec: PlaybackProgress = {
        episodeId: currentEpisode.id,
        positionSec: pos,
        durationSec: dur || currentEpisode.durationSec,
        completed: dur > 0 && pos >= dur - 10,
        updatedAt: Date.now(),
      };
      savePlaybackProgress(rec).catch(() => {});
      setProgressMap((prev) => ({ ...prev, [currentEpisode.id]: rec }));
    };

    const syncPositionState = () => {
      if (!settings.notifyLockscreenControls || !('mediaSession' in navigator) || !currentEpisode) return;
      if (typeof navigator.mediaSession.setPositionState !== 'function') return;
      const rawDur =
        (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
        currentEpisode.durationSec ||
        0;
      if (rawDur <= 0) return;
      const pos = Math.min(rawDur, Math.max(0, audio.currentTime || 0));
      try {
        navigator.mediaSession.setPositionState({
          duration: rawDur,
          playbackRate: audio.playbackRate || settings.playbackSpeed || 1,
          position: pos,
        });
      } catch {
        // Ignore if browser rejects position state on transitioning stream
      }
    };

    const onTimeUpdate = () => {
      if (Date.now() < ignoreTimeUpdateUntilRef.current || audio.seeking) return;
      const pos = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;

      // Check wall-clock sleep timer during background audio playback
      syncSleepCountdownRef.current();

      // Avoid React re-renders while the screen is off or backgrounded
      if (!document.hidden) {
        const wholeSec = Math.floor(pos);
        if (wholeSec !== lastDisplayedSec) {
          lastDisplayedSec = wholeSec;
          setPlaybackClockTime(pos);
          syncPositionState();
        }
        const wholeDur = Math.round(dur);
        if (wholeDur !== lastKnownDuration) {
          lastKnownDuration = wholeDur;
          setPlaybackClockDuration(dur);
          syncPositionState();
        }
      }

      persistProgressNow(false);
    };

    const onSeeked = () => {
      ignoreTimeUpdateUntilRef.current = 0;
      const pos = audio.currentTime || 0;
      lastDisplayedSec = Math.floor(pos);
      setPlaybackClockTime(pos);
      syncPositionState();
      persistProgressNow(true);
    };

    const onLoadedDataOrMeta = () => {
      syncPositionState();
    };

    const onEnded = () => {
      setIsPlaying(false);
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'paused';
        } catch {
          // ignore
        }
      }
      if (currentEpisode) {
        const rec: PlaybackProgress = {
          episodeId: currentEpisode.id,
          positionSec: audio.duration || currentEpisode.durationSec,
          durationSec: audio.duration || currentEpisode.durationSec,
          completed: true,
          updatedAt: Date.now(),
        };
        savePlaybackProgress(rec).catch(() => {});
        setProgressMap((prev) => ({ ...prev, [currentEpisode.id]: rec }));
      }
      if (sleepEndOfEpisode) {
        setSleepEndOfEpisode(false);
        showToast(t.toastSleepEndedEpisode);
        return;
      }
      playNextInQueue();
    };

    const onPlay = () => {
      setIsPlaying(true);
      if (settings.notifyLockscreenControls && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'playing';
        } catch {
          // ignore
        }
        syncPositionState();
      }
    };
    const onPause = () => {
      setIsPlaying(false);
      if (settings.notifyLockscreenControls && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'paused';
        } catch {
          // ignore
        }
        syncPositionState();
      }
      if (currentEpisode) {
        persistProgressNow(true);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistProgressNow(true);
      } else if (document.visibilityState === 'visible') {
        syncSleepCountdownRef.current();
        const pos = audio.currentTime || 0;
        const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
        lastDisplayedSec = Math.floor(pos);
        lastKnownDuration = Math.round(dur);
        setPlaybackClock(pos, dur);
        syncPositionState();
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('loadedmetadata', onLoadedDataOrMeta);
    audio.addEventListener('loadeddata', onLoadedDataOrMeta);
    audio.addEventListener('ratechange', onLoadedDataOrMeta);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('loadedmetadata', onLoadedDataOrMeta);
      audio.removeEventListener('loadeddata', onLoadedDataOrMeta);
      audio.removeEventListener('ratechange', onLoadedDataOrMeta);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    currentEpisode,
    sleepEndOfEpisode,
    playNextInQueue,
    showToast,
    t,
    settings.notifyLockscreenControls,
    settings.playbackSpeed,
  ]);

  // Android edge back-swipe & hardware back navigation handler
  const handleBackGesture = useCallback(() => {
    if (showExitConfirm) {
      setShowExitConfirm(false);
      return;
    }
    if (showStoragePrompt) {
      handleDismissStoragePrompt();
      return;
    }
    if (showBatteryPrompt) {
      handleDismissBatteryPrompt();
      return;
    }
    if (inspectedEpisode) {
      setInspectedEpisode(null);
      return;
    }
    if (fullPlayerOpen) {
      setFullPlayerOpen(false);
      return;
    }
    if (selectedChannel) {
      setSelectedChannel(null);
      return;
    }
    if (tabHistoryRef.current.length > 0) {
      const prev = tabHistoryRef.current[tabHistoryRef.current.length - 1];
      tabHistoryRef.current = tabHistoryRef.current.slice(0, -1);
      setActiveTab(prev);
      return;
    }
    if (activeTab !== 'discover') {
      setActiveTab('discover');
      return;
    }

    if (isNativeAndroidApp()) {
      const now = Date.now();
      if (now - lastRootBackAtRef.current < 3500) {
        lastRootBackAtRef.current = 0;
        setShowExitConfirm(true);
      } else {
        lastRootBackAtRef.current = now;
        showToast(t.toastBackAgainToExit);
      }
    }
  }, [
    showExitConfirm,
    showStoragePrompt,
    handleDismissStoragePrompt,
    showBatteryPrompt,
    handleDismissBatteryPrompt,
    inspectedEpisode,
    fullPlayerOpen,
    selectedChannel,
    activeTab,
    showToast,
    t,
  ]);

  useEffect(() => {
    const onAndroidBack = () => handleBackGesture();
    window.addEventListener('earful:android-back', onAndroidBack);
    return () => window.removeEventListener('earful:android-back', onAndroidBack);
  }, [handleBackGesture]);

  // PWA / Mobile Browser Back Navigation (intercept popstate so Back navigates in-app instead of exiting)
  const isHandlingBrowserBackRef = useRef(false);
  const prevNavDepthRef = useRef({
    hasChannel: false,
    fullPlayer: false,
    hasInspected: false,
    tab: activeTab,
    storagePrompt: false,
    batteryPrompt: false,
  });

  const pushBrowserBackGuard = useCallback(() => {
    if (isNativeAndroidApp() || typeof window === 'undefined') return;
    try {
      window.history.pushState({ __earfulGuard: true }, '', window.location.href);
    } catch {
      // ignore history errors in restricted frames
    }
  }, []);

  useEffect(() => {
    if (isNativeAndroidApp()) return;

    const ensureInitialGuard = () => {
      const st = window.history.state as { __earfulGuard?: boolean } | null;
      if (!st?.__earfulGuard) {
        pushBrowserBackGuard();
      }
    };

    let resetTimer: number | null = null;
    const onPopState = () => {
      isHandlingBrowserBackRef.current = true;
      window.dispatchEvent(new CustomEvent('earful:android-back'));
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        isHandlingBrowserBackRef.current = false;
        resetTimer = null;
      }, 60);
    };

    const onPushGuard = () => {
      pushBrowserBackGuard();
    };

    window.addEventListener('pointerdown', ensureInitialGuard, { passive: true });
    window.addEventListener('keydown', ensureInitialGuard, { passive: true });
    window.addEventListener('popstate', onPopState);
    window.addEventListener('earful:push-back-guard', onPushGuard);

    return () => {
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      window.removeEventListener('pointerdown', ensureInitialGuard);
      window.removeEventListener('keydown', ensureInitialGuard);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('earful:push-back-guard', onPushGuard);
    };
  }, [pushBrowserBackGuard]);

  useEffect(() => {
    if (isNativeAndroidApp()) return;
    const prev = prevNavDepthRef.current;
    const cur = {
      hasChannel: Boolean(selectedChannel),
      fullPlayer: fullPlayerOpen,
      hasInspected: Boolean(inspectedEpisode),
      tab: activeTab,
      storagePrompt: showStoragePrompt,
      batteryPrompt: showBatteryPrompt,
    };
    prevNavDepthRef.current = cur;

    if (isHandlingBrowserBackRef.current) {
      isHandlingBrowserBackRef.current = false;
      return;
    }

    const openedNewLayer =
      (!prev.hasChannel && cur.hasChannel) ||
      (!prev.fullPlayer && cur.fullPlayer) ||
      (!prev.hasInspected && cur.hasInspected) ||
      prev.tab !== cur.tab ||
      (!prev.storagePrompt && cur.storagePrompt) ||
      (!prev.batteryPrompt && cur.batteryPrompt);

    if (openedNewLayer) {
      pushBrowserBackGuard();
    }
  }, [
    selectedChannel,
    fullPlayerOpen,
    inspectedEpisode,
    activeTab,
    showStoragePrompt,
    showBatteryPrompt,
    pushBrowserBackGuard,
  ]);

  const syncSleepCountdown = useCallback(() => {
    const deadline = sleepDeadlineMsRef.current;
    if (deadline === null) return;

    const remSec = Math.ceil((deadline - Date.now()) / 1000);
    if (remSec <= 0) {
      sleepDeadlineMsRef.current = null;
      sleepRemainingRef.current = null;
      if (audioRef.current) {
        audioRef.current.pause();
        try {
          audioRef.current.volume = 1;
        } catch {
          // ignore on iOS WebKit where volume is hardware-controlled
        }
      }
      setIsPlaying(false);
      setSleepRemainingSec(null);
      showToast(t.toastSleepExpired);
      return;
    }

    if (audioRef.current && remSec <= 10) {
      try {
        audioRef.current.volume = Math.max(0.05, remSec / 10);
      } catch {
        // ignore on iOS WebKit
      }
    }

    sleepRemainingRef.current = remSec;
    if (!document.hidden) {
      setSleepRemainingSec((prev) => (prev === remSec ? prev : remSec));
    }
  }, [showToast, t]);

  useEffect(() => {
    syncSleepCountdownRef.current = syncSleepCountdown;
  }, [syncSleepCountdown]);

  // Sleep Timer Countdown (wall-clock accurate even when locked/throttled in mobile PWAs)
  const hasMinuteSleepTimer = sleepRemainingSec !== null;
  useEffect(() => {
    if (!hasMinuteSleepTimer || sleepRemainingRef.current === null) {
      sleepDeadlineMsRef.current = null;
      return;
    }

    if (!isPlaying) {
      if (sleepDeadlineMsRef.current !== null) {
        const pausedRem = Math.max(1, Math.ceil((sleepDeadlineMsRef.current - Date.now()) / 1000));
        sleepDeadlineMsRef.current = null;
        sleepRemainingRef.current = pausedRem;
        setSleepRemainingSec(pausedRem);
      }
      if (audioRef.current) {
        try {
          audioRef.current.volume = 1;
        } catch {
          // ignore on iOS WebKit
        }
      }
      return;
    }

    if (sleepDeadlineMsRef.current === null) {
      sleepDeadlineMsRef.current = Date.now() + sleepRemainingRef.current * 1000;
    }

    const msLeft = Math.max(50, sleepDeadlineMsRef.current - Date.now());
    const exactTimeout = setTimeout(syncSleepCountdown, msLeft + 40);
    const interval = setInterval(syncSleepCountdown, 1000);

    return () => {
      clearTimeout(exactTimeout);
      clearInterval(interval);
    };
  }, [hasMinuteSleepTimer, isPlaying, sleepTimerVersion, syncSleepCountdown]);

  const handleSetSleepTimer = useCallback(
    (minutes: number | null, endOfEpisode = false, silent = false) => {
      if (audioRef.current) {
        try {
          audioRef.current.volume = 1;
        } catch {
          // ignore on iOS WebKit
        }
      }
      if (endOfEpisode) {
        sleepDeadlineMsRef.current = null;
        sleepRemainingRef.current = null;
        setSleepRemainingSec(null);
        setSleepEndOfEpisode(true);
        setSleepTimerVersion((v) => v + 1);
        if (!silent) showToast(t.toastSleepEndOfEpSet);
      } else if (minutes !== null) {
        const secs = minutes * 60;
        sleepRemainingRef.current = secs;
        sleepDeadlineMsRef.current = isPlaying ? Date.now() + secs * 1000 : null;
        setSleepEndOfEpisode(false);
        setSleepRemainingSec(secs);
        setSleepTimerVersion((v) => v + 1);
        if (!silent) showToast(t.toastSleepMinutesSet(minutes));
      } else {
        sleepDeadlineMsRef.current = null;
        sleepRemainingRef.current = null;
        setSleepEndOfEpisode(false);
        setSleepRemainingSec(null);
        setSleepTimerVersion((v) => v + 1);
        if (!silent) showToast(t.toastSleepCancelled);
      }
    },
    [isPlaying, showToast, t]
  );

  // Android / Lockscreen MediaSession & Native Foreground Service Integration
  useEffect(() => {
    const active = Boolean(currentEpisode && settings.notifyLockscreenControls && (isPlaying || lastNativePlaybackRef.current.active));
    const episodeId = active && currentEpisode ? currentEpisode.id : null;
    const prev = lastNativePlaybackRef.current;

    if (prev.active === active && prev.playing === isPlaying && prev.episodeId === episodeId) {
      return;
    }
    lastNativePlaybackRef.current = { active, playing: isPlaying, episodeId };

    if (active && currentEpisode) {
      const audio = audioRef.current;
      const posSec = audio ? audio.currentTime || 0 : 0;
      const durSec =
        (audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
        currentEpisode.durationSec ||
        0;
      setNativeBackgroundPlayback(
        true,
        currentEpisode.title,
        currentEpisode.podcastTitle,
        isPlaying,
        posSec,
        durSec
      );
    } else {
      setNativeBackgroundPlayback(false);
    }
  }, [currentEpisode, isPlaying, settings.notifyLockscreenControls]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }

    const safeAction = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported MediaSession action on this OS/WebKit version
      }
    };

    if (!settings.notifyLockscreenControls || !currentEpisode) {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
      safeAction('play', null);
      safeAction('pause', null);
      safeAction('stop', null);
      safeAction('seekbackward', null);
      safeAction('seekforward', null);
      safeAction('seekto', null);
      safeAction('previoustrack', null);
      safeAction('nexttrack', null);
      return;
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const artworkList: MediaImage[] = [];
    if (currentEpisode.artworkUrl && currentEpisode.artworkUrl.startsWith('http')) {
      artworkList.push({ src: currentEpisode.artworkUrl, sizes: '512x512' });
    }
    if (origin) {
      artworkList.push(
        { src: `${origin}/pwa-512x512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${origin}/pwa-192x192.png`, sizes: '192x192', type: 'image/png' }
      );
    } else {
      artworkList.push({ src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' });
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentEpisode.title,
      artist: currentEpisode.podcastTitle || 'Earful',
      album: 'Earful',
      artwork: artworkList,
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

    const audio = audioRef.current;
    if (audio && typeof navigator.mediaSession.setPositionState === 'function') {
      const rawDur =
        (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0) ||
        currentEpisode.durationSec ||
        0;
      if (rawDur > 0) {
        try {
          navigator.mediaSession.setPositionState({
            duration: rawDur,
            playbackRate: audio.playbackRate || settings.playbackSpeed || 1,
            position: Math.min(rawDur, Math.max(0, audio.currentTime || 0)),
          });
        } catch {
          // Ignore transient metadata state errors
        }
      }
    }

    safeAction('play', () => {
      const el = audioRef.current;
      if (!el) return;
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    });
    safeAction('pause', () => {
      const el = audioRef.current;
      if (!el) return;
      el.pause();
      setIsPlaying(false);
    });
    safeAction('stop', () => {
      const el = audioRef.current;
      if (!el) return;
      el.pause();
      setIsPlaying(false);
    });
    safeAction('seekbackward', (details) => {
      handleSkip(-(details.seekOffset || settings.skipBackwardSec));
    });
    safeAction('seekforward', (details) => {
      handleSkip(details.seekOffset || settings.skipForwardSec);
    });
    safeAction('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        handleSeek(details.seekTime);
      }
    });
    safeAction('previoustrack', () => {
      handleSeek(0);
    });
    safeAction('nexttrack', () => {
      playNextInQueue();
    });
  }, [
    currentEpisode,
    isPlaying,
    settings.notifyLockscreenControls,
    settings.playbackSpeed,
    settings.skipBackwardSec,
    settings.skipForwardSec,
    handleSkip,
    handleSeek,
    playNextInQueue,
  ]);

  useEffect(() => {
    const onNativeMediaAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action?: string; seekSec?: number }>).detail;
      const action = detail?.action;
      const audio = audioRef.current;
      if (!action || !audio || !currentEpisode) return;

      if (action === 'play') {
        audio.play().then(() => setIsPlaying(true)).catch(() => {});
      } else if (action === 'pause' || action === 'stop') {
        audio.pause();
        setIsPlaying(false);
      } else if (action === 'rewind') {
        handleSkip(-settings.skipBackwardSec);
      } else if (action === 'forward') {
        handleSkip(settings.skipForwardSec);
      } else if (action === 'next') {
        playNextInQueue();
      } else if (action === 'seekto' && typeof detail.seekSec === 'number' && detail.seekSec >= 0) {
        handleSeek(detail.seekSec);
      }
    };

    window.addEventListener('earful:media-action', onNativeMediaAction);
    return () => window.removeEventListener('earful:media-action', onNativeMediaAction);
  }, [
    currentEpisode,
    handleSkip,
    handleSeek,
    playNextInQueue,
    settings.skipBackwardSec,
    settings.skipForwardSec,
  ]);

  // Queue & Folder Handlers
  const handleAddToQueue = useCallback(
    async (ep: PodcastEpisode) => {
      await saveEpisodesForChannel([ep]);
      setCachedEpisodes(await getAllCachedEpisodes());
      setQueueIds((prev) => {
        if (prev.includes(ep.id)) return prev;
        const next = [...prev, ep.id];
        saveQueue(next).catch(() => {});
        return next;
      });
      showToast(t.toastAddedToQueue(ep.title));
    },
    [showToast, t]
  );

  const handlePlayFolder = useCallback(
    (eps: PodcastEpisode[]) => {
      if (eps.length === 0) return;
      const ids = eps.map((e) => e.id);
      setQueueIds(ids);
      saveQueue(ids).catch(() => {});
      playEpisode(eps[0]);
      showToast(t.toastFolderPlaybackStarted(eps.length));
    },
    [playEpisode, showToast, t]
  );

  const handleMoveQueueItem = useCallback((index: number, dir: -1 | 1) => {
    setQueueIds((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      saveQueue(next).catch(() => {});
      return next;
    });
  }, []);

  const handleRemoveQueueItem = useCallback((episodeId: string) => {
    setQueueIds((prev) => {
      const next = prev.filter((id) => id !== episodeId);
      saveQueue(next).catch(() => {});
      return next;
    });
  }, []);

  const handleClearQueue = useCallback(() => {
    setQueueIds([]);
    saveQueue([]).catch(() => {});
  }, []);

  const handleDeleteDownload = useCallback(
    async (episodeId: string) => {
      await deleteOfflineAudio(episodeId);
      setDownloads(await getAllDownloadsMeta());
      showToast(t.toastDownloadDeleted);
    },
    [showToast, t]
  );

  const handleClearAllDownloads = useCallback(async () => {
    await clearAllOfflineAudio();
    setDownloads([]);
    showToast(t.toastAllDownloadsDeleted);
  }, [showToast, t]);

  const handleMoveEpisodeToFolder = useCallback(
    async (episodeId: string, folderId: string) => {
      await updateDownloadFolder(episodeId, folderId);
      setDownloads(await getAllDownloadsMeta());
      showToast(t.toastMovedToFolder);
    },
    [showToast, t]
  );

  const handleCreateCustomFolder = useCallback(
    async (name: string) => {
      const folder: CustomPlaylistFolder = {
        id: `custom_${Date.now()}`,
        name,
        episodeIds: [],
        createdAt: Date.now(),
      };
      await saveCustomFolder(folder);
      setCustomFolders(await getAllCustomFolders());
      showToast(t.toastFolderCreated(name));
    },
    [showToast, t]
  );

  const handleDeleteCustomFolder = useCallback(
    async (folderId: string) => {
      for (const dl of downloads) {
        if (dl.folderId === folderId) {
          await updateDownloadFolder(dl.id, 'other');
        }
      }
      await deleteCustomFolder(folderId);
      setDownloads(await getAllDownloadsMeta());
      setCustomFolders(await getAllCustomFolders());
    },
    [downloads]
  );

  const handleToggleChannelAutoDownload = useCallback(async (feedUrl: string) => {
    const sub = subscriptions.find((s) => s.feedUrl === feedUrl);
    if (!sub) return;
    const updated = { ...sub, autoDownload: !sub.autoDownload };
    await saveSubscription(updated);
    setSubscriptions(await getAllSubscriptions());
    setSelectedChannel((prev) => (prev?.feedUrl === feedUrl ? updated : prev));
  }, [subscriptions]);

  // OPML Export & Import
  const handleExportOpml = useCallback(async () => {
    if (subscriptions.length === 0) return;
    const xml = exportSubscriptionsToOpml(subscriptions);
    const filename = 'earful-subscriptions.opml';

    if (isNativeApp()) {
      const savedPath = await saveNativeDownloadFile(filename, xml, 'text/xml');
      if (savedPath) {
        showToast(t.toastOpmlExportedPath(subscriptions.length, savedPath));
        return;
      }
    }

    const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toastOpmlExported(subscriptions.length));
  }, [subscriptions, showToast, t]);

  const importOpmlText = useCallback(
    async (text: string) => {
      try {
        const entries = parseOpmlXml(text);
        if (entries.length === 0) {
          showToast(t.toastOpmlNoChannels, 'error');
          return;
        }
        showToast(t.toastOpmlImporting(entries.length));
        let imported = 0;
        for (const entry of entries) {
          try {
            if (subscribedUrls.has(entry.feedUrl)) continue;
            if (isOnline) {
              const { channel, episodes } = await fetchFeed(entry.feedUrl);
              await saveSubscription(channel);
              await saveEpisodesForChannel(episodes);
            } else {
              await saveSubscription({
                feedUrl: entry.feedUrl,
                title: entry.title,
                author: 'OPML Import',
                description: '',
                artworkUrl: '',
                websiteUrl: entry.websiteUrl || '',
                language: 'en',
                categories: [],
                subscribedAt: Date.now(),
                autoDownload: false,
              });
            }
            imported++;
          } catch {
            // Skip unreachable feed
          }
        }
        setSubscriptions(await getAllSubscriptions());
        setCachedEpisodes(await getAllCachedEpisodes());
        if (imported > 0 && lastSyncAt === null) {
          const now = Date.now();
          setLastSyncAt(now);
          try {
            localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
          } catch {
            // ignore
          }
        }
        showToast(t.toastOpmlImported(imported));
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.toastOpmlImportError, 'error');
      }
    },
    [subscribedUrls, isOnline, fetchFeed, lastSyncAt, showToast, t]
  );

  const handleImportOpmlFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        await importOpmlText(text);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.toastOpmlImportError, 'error');
      }
    },
    [importOpmlText, showToast, t]
  );

  const handleOpenChannelFromEpisode = useCallback(
    (feedUrl: string, podcastTitle: string, artworkUrl: string) => {
      setInspectedEpisode(null);
      setFullPlayerOpen(false);
      handleOpenChannelFeed(feedUrl, {
        id: feedUrl,
        title: podcastTitle,
        author: '',
        artworkUrl,
        feedUrl,
        genres: [],
        trackCount: 0,
      });
    },
    [handleOpenChannelFeed]
  );

  const navItems = useMemo<{ id: ActiveTab; label: string; icon: React.ReactNode }[]>(
    () => [
      { id: 'discover', label: t.navDiscover, icon: <Compass className="w-5 h-5" /> },
      { id: 'library', label: t.navSubscriptions, icon: <Library className="w-5 h-5" /> },
      { id: 'playlists', label: t.navPlaylists, icon: <ListMusic className="w-5 h-5" /> },
      { id: 'settings', label: t.navSettings, icon: <Settings className="w-5 h-5" /> },
    ],
    [t]
  );

  const handleCloseChannel = useCallback(() => setSelectedChannel(null), []);
  const handleRefreshSelectedChannel = useCallback(
    (url: string) => handleOpenChannelFeed(url, undefined, true),
    [handleOpenChannelFeed]
  );
  const handleSelectChannelFromLibrary = useCallback(
    (ch: PodcastChannel) => handleOpenChannelFeed(ch.feedUrl),
    [handleOpenChannelFeed]
  );
  const handleManualRefreshAll = useCallback(() => handleRefreshAll(false), [handleRefreshAll]);
  const handleNavigateDiscover = useCallback(() => navigateToTab('discover'), [navigateToTab]);
  const handleRefreshPermissions = useCallback(() => {
    refreshStorageStatus();
    refreshBatteryStatus();
  }, [refreshStorageStatus, refreshBatteryStatus]);
  const handleOpmlPickError = useCallback(
    (msg: string) => showToast(msg || t.toastOpmlPickError, 'error'),
    [showToast, t]
  );
  const handleSkipForward = useCallback(
    () => handleSkip(settings.skipForwardSec),
    [handleSkip, settings.skipForwardSec]
  );
  const handleSkipBackward = useCallback(
    () => handleSkip(-settings.skipBackwardSec),
    [handleSkip, settings.skipBackwardSec]
  );
  const handleOpenFullPlayer = useCallback(() => setFullPlayerOpen(true), []);
  const handleCloseFullPlayer = useCallback(() => setFullPlayerOpen(false), []);
  const handleCloseInspected = useCallback(() => setInspectedEpisode(null), []);
  const handleChangeSpeed = useCallback(
    (speed: number) => handleUpdateSettings({ playbackSpeed: speed }),
    [handleUpdateSettings]
  );

  const hasNextInQueue = useMemo(() => {
    if (!currentEpisode || queueIds.length === 0) return false;
    const idx = queueIds.indexOf(currentEpisode.id);
    return idx >= 0 ? idx < queueIds.length - 1 : queueIds.length > 0;
  }, [currentEpisode, queueIds]);

  return (
    <I18nProvider lang={effectiveLanguage}>
      <div className="min-h-screen w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900 dark:bg-[#0B0D12] dark:text-slate-100 flex flex-col lg:flex-row">
        <audio ref={audioRef} preload="metadata" playsInline />

        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0F1219] z-30">
          <div className="p-6 flex items-center gap-3">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_uzvc92uzvc92uzvc_0102b7ff.jfif"
              alt="Earful"
              className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
            />
          <span className="text-xl font-bold font-display tracking-tight whitespace-nowrap">
            Earful
          </span>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id && !selectedChannel;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                    : undefined
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 space-y-3 border-t border-slate-200 dark:border-slate-800/80">
          {!isOnline && (
            <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400 px-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{t.offlineModeActive}</span>
            </div>
          )}
          <PWAInstallButton />
        </div>
      </aside>

      {/* Main Content Area (no top header on mobile so status bar / clock are never overlapped) */}
      <main
        className={`flex-1 min-w-0 w-full max-w-full overflow-x-clip lg:pl-64 pt-[max(var(--safe-top),12px)] lg:pt-0 ${
          currentEpisode
            ? 'pb-[calc(8.75rem+var(--safe-bottom))] lg:pb-24'
            : 'pb-[calc(4.75rem+var(--safe-bottom))] lg:pb-12'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 min-w-0">
          {selectedChannel ? (
            <ChannelDetailView
              channel={selectedChannel}
              episodes={selectedChannelEpisodes}
              isSubscribed={subscribedUrls.has(selectedChannel.feedUrl)}
              isLoadingFeed={loadingFeed}
              currentEpisodeId={currentEpisode?.id}
              isPlaying={isPlaying}
              downloadedIds={downloadedIds}
              downloadingIds={downloadingIds}
              progressMap={progressMap}
              compactDensity={settings.density === 'compact'}
              onBack={handleCloseChannel}
              onToggleSubscribe={handleToggleSubscribe}
              onRefreshFeed={handleRefreshSelectedChannel}
              onPlayEpisode={playEpisode}
              onInspectEpisode={setInspectedEpisode}
              onAddToQueue={handleAddToQueue}
              onDownloadEpisode={handleDownloadEpisode}
              onDeleteDownload={handleDeleteDownload}
              onToggleAutoDownload={handleToggleChannelAutoDownload}
            />
          ) : activeTab === 'discover' ? (
            <DiscoverView
              discoverCountry={settings.discoverCountry}
              subscribedUrls={subscribedUrls}
              isOnline={isOnline}
              inProgressEpisodes={inProgressEpisodes}
              progressMap={progressMap}
              currentEpisodeId={currentEpisode?.id}
              isPlaying={isPlaying}
              onChangeDiscoverCountry={handleChangeDiscoverCountry}
              onPlayEpisode={playEpisode}
              onInspectEpisode={setInspectedEpisode}
              onRemoveInProgress={handleRemoveInProgress}
              onClearAllInProgress={handleClearAllInProgress}
              onSelectChannelFeed={handleOpenChannelFeed}
              onQuickSubscribe={handleQuickSubscribe}
            />
          ) : activeTab === 'library' ? (
            <LibraryView
              subscriptions={subscriptions}
              recentEpisodes={recentEpisodes}
              downloadedIds={downloadedIds}
              currentEpisodeId={currentEpisode?.id}
              isPlaying={isPlaying}
              isRefreshingAll={refreshingAll}
              progressMap={progressMap}
              compactDensity={settings.density === 'compact'}
              onSelectChannel={handleSelectChannelFromLibrary}
              onRefreshAll={handleManualRefreshAll}
              onPlayEpisode={playEpisode}
              onInspectEpisode={setInspectedEpisode}
              onDownloadEpisode={handleDownloadEpisode}
              onNavigateDiscover={handleNavigateDiscover}
            />
          ) : activeTab === 'playlists' ? (
            <PlaylistsView
              downloads={downloads}
              customFolders={customFolders}
              queueEpisodes={queueEpisodes}
              progressMap={progressMap}
              currentEpisodeId={currentEpisode?.id}
              isPlaying={isPlaying}
              onPlayEpisode={playEpisode}
              onInspectEpisode={setInspectedEpisode}
              onPlayFolder={handlePlayFolder}
              onDeleteDownload={handleDeleteDownload}
              onMoveEpisodeToFolder={handleMoveEpisodeToFolder}
              onCreateCustomFolder={handleCreateCustomFolder}
              onDeleteCustomFolder={handleDeleteCustomFolder}
              onMoveQueueItem={handleMoveQueueItem}
              onRemoveQueueItem={handleRemoveQueueItem}
              onClearQueue={handleClearQueue}
            />
          ) : (
            <SettingsView
              settings={settings}
              resolvedLanguage={effectiveLanguage}
              subscriptionCount={subscriptions.length}
              downloadCount={downloads.length}
              totalDownloadBytes={totalDownloadBytes}
              batteryExemptStatus={batteryExemptStatus}
              storagePermStatus={storagePermStatus}
              lastSyncAt={lastSyncAt}
              onRequestBatteryExempt={handleRequestBatteryExempt}
              onRequestStoragePermission={handleRequestStoragePermission}
              onRefreshPermissions={handleRefreshPermissions}
              onUpdateSettings={handleUpdateSettings}
              onClearAllDownloads={handleClearAllDownloads}
              onExportOpml={handleExportOpml}
              onImportOpmlFile={handleImportOpmlFile}
              onImportOpmlText={importOpmlText}
              onOpmlPickError={handleOpmlPickError}
            />
          )}
        </div>
      </main>

      {/* Bottom Sticky Dock: Mini Player + Mobile Nav */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-40">
        <AnimatePresence>
          {currentEpisode && (
            <MiniPlayerBar
              episode={currentEpisode}
              isPlaying={isPlaying}
              isOfflineSource={isOfflineSource}
              playbackSpeed={settings.playbackSpeed}
              sleepRemainingSec={sleepRemainingSec}
              sleepEndOfEpisode={sleepEndOfEpisode}
              onTogglePlay={handleTogglePlay}
              onSkipForward={handleSkipForward}
              onCycleSpeed={handleCycleSpeed}
              onOpenFull={handleOpenFullPlayer}
            />
          )}
        </AnimatePresence>

        <nav className="lg:hidden bg-white/[0.97] dark:bg-[#0F1219]/[0.97] border-t border-slate-200 dark:border-slate-800/90 pb-safe pl-[var(--safe-left)] pr-[var(--safe-right)]">
          <div className="grid grid-cols-4 h-14">
            {navItems.map((item) => {
              const active = activeTab === item.id && !selectedChannel;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                    active ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  style={active ? { color: 'var(--accent-primary)' } : undefined}
                >
                  {item.icon}
                  <span className="text-[0.7rem] leading-tight tracking-tight">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Full Screen Player Sheet */}
      <AnimatePresence>
        {fullPlayerOpen && currentEpisode && (
          <FullPlayerModal
            episode={currentEpisode}
            isPlaying={isPlaying}
            isOfflineSource={isOfflineSource}
            playbackSpeed={settings.playbackSpeed}
            skipForwardSec={settings.skipForwardSec}
            skipBackwardSec={settings.skipBackwardSec}
            sleepRemainingSec={sleepRemainingSec}
            sleepEndOfEpisode={sleepEndOfEpisode}
            hasNextInQueue={hasNextInQueue}
            onClose={handleCloseFullPlayer}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onSkipBackward={handleSkipBackward}
            onSkipForward={handleSkipForward}
            onNextTrack={playNextInQueue}
            onChangeSpeed={handleChangeSpeed}
            onSetSleepTimer={handleSetSleepTimer}
            onInspectEpisode={setInspectedEpisode}
          />
        )}
      </AnimatePresence>

      {/* Episode Content Detail Sheet */}
      <AnimatePresence>
        {inspectedEpisode && (
          <EpisodeDetailModal
            episode={inspectedEpisode}
            isCurrent={currentEpisode?.id === inspectedEpisode.id}
            isPlaying={isPlaying}
            isDownloaded={downloadedIds.has(inspectedEpisode.id)}
            downloadProgress={downloadingIds[inspectedEpisode.id]}
            progress={progressMap[inspectedEpisode.id]}
            onClose={handleCloseInspected}
            onOpenChannel={handleOpenChannelFromEpisode}
            onPlayEpisode={playEpisode}
            onRestartEpisode={handleRestartEpisode}
            onRemoveProgress={handleRemoveInProgress}
            onAddToQueue={handleAddToQueue}
            onDownloadEpisode={handleDownloadEpisode}
            onDeleteDownload={handleDeleteDownload}
          />
        )}
      </AnimatePresence>

      {/* First-Launch Storage Access Permission Prompt */}
      <AnimatePresence>
        {showStoragePrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                  >
                    <HardDrive className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {t.storagePromptTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.storagePromptSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDismissStoragePrompt}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.storagePromptBody}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDismissStoragePrompt}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.laterButton}
                </button>
                <button
                  type="button"
                  onClick={handleRequestStoragePermission}
                  className="min-h-[44px] px-5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                >
                  {t.allowButton}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First-Launch Battery Optimization & Background Playback Prompt */}
      <AnimatePresence>
        {showBatteryPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                  >
                    <BatteryCharging className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {t.batteryPromptTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.batteryPromptSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDismissBatteryPrompt}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.batteryPromptBody}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDismissBatteryPrompt}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.laterButton}
                </button>
                <button
                  type="button"
                  onClick={handleRequestBatteryExempt}
                  className="min-h-[44px] px-5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                >
                  {t.allowButton}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exit Confirmation Modal */}
      <AnimatePresence>
        {showExitConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.exitConfirmTitle}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t.exitConfirmBody}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowExitConfirm(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.stayButton}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExitConfirm(false);
                    exitNativeApp();
                  }}
                  className="min-h-[42px] px-5 rounded-xl text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                >
                  {t.exitButton}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed top-[max(var(--safe-top),16px)] lg:top-6 right-3 left-3 sm:left-auto z-50 sm:max-w-sm rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl border flex items-center gap-3 ${
              toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-800 text-rose-100'
                : 'bg-slate-900/95 border-slate-700 text-slate-100'
            }`}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label={t.closeNotification}
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </I18nProvider>
  );
}
