export type ThemeMode = 'dark' | 'amoled' | 'light';
export type AccentColor = 'sky' | 'amber' | 'emerald' | 'indigo' | 'rose';
export type FontSizeScale = 'sm' | 'md' | 'lg' | 'xl';
export type LayoutDensity = 'comfortable' | 'compact';
export type AppLanguage = 'en' | 'de' | 'hu';
export type LanguagePreference = 'auto' | AppLanguage;

export interface PodcastSearchResult {
  id: string;
  title: string;
  author: string;
  feedUrl: string;
  artworkUrl: string;
  genres: string[];
  trackCount: number;
}

export interface PodcastChannel {
  feedUrl: string;
  title: string;
  author: string;
  description: string;
  artworkUrl: string;
  websiteUrl: string;
  language: string;
  categories: string[];
  subscribedAt: number;
  autoDownload: boolean;
}

export interface PodcastEpisode {
  id: string;
  feedUrl: string;
  podcastTitle: string;
  title: string;
  description: string;
  audioUrl: string;
  pubDate: string;
  durationSec: number;
  fileSizeBytes: number;
  artworkUrl: string;
  categories: string[];
}

export interface DownloadedEpisodeMeta {
  id: string;
  feedUrl: string;
  podcastTitle: string;
  title: string;
  description: string;
  audioUrl: string;
  pubDate: string;
  durationSec: number;
  artworkUrl: string;
  categories: string[];
  sizeBytes: number;
  downloadedAt: number;
  folderId: string;
}

export interface CustomPlaylistFolder {
  id: string;
  name: string;
  episodeIds: string[];
  createdAt: number;
}

export interface PlaybackProgress {
  episodeId: string;
  positionSec: number;
  durationSec: number;
  completed: boolean;
  updatedAt: number;
}

export interface AppSettings {
  language: LanguagePreference;
  discoverCountry: string;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  fontSize: FontSizeScale;
  density: LayoutDensity;
  playbackSpeed: number;
  refreshIntervalHours: number;
  wifiOnlyDownload: boolean;
  autoDownloadNew: boolean;
  maxDownloadsPerChannel: number;
  audioQuality: 'high' | 'medium' | 'saver';
  notifyNewEpisodes: boolean;
  notifyDownloadComplete: boolean;
  notifyLockscreenControls: boolean;
  skipForwardSec: number;
  skipBackwardSec: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'auto',
  discoverCountry: 'worldwide',
  themeMode: 'dark',
  accentColor: 'sky',
  fontSize: 'md',
  density: 'comfortable',
  playbackSpeed: 1.0,
  refreshIntervalHours: 6,
  wifiOnlyDownload: true,
  autoDownloadNew: false,
  maxDownloadsPerChannel: 5,
  audioQuality: 'high',
  notifyNewEpisodes: true,
  notifyDownloadComplete: true,
  notifyLockscreenControls: true,
  skipForwardSec: 30,
  skipBackwardSec: 15,
};
