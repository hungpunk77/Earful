import React, { createContext, useContext } from 'react';
import type { AccentColor, AppLanguage, FontSizeScale, LanguagePreference } from '../types/podcast';

export interface Translations {
  // Navigation & App Shell
  navDiscover: string;
  navSubscriptions: string;
  navPlaylists: string;
  navSettings: string;
  offlineModeActive: string;
  close: string;
  closeNotification: string;
  back: string;
  refresh: string;

  // Categories
  catFeatured: string;
  catTech: string;
  catScience: string;
  catBusiness: string;
  catCulture: string;
  catNews: string;
  catHealth: string;

  // Discover View
  searchPlaceholder: string;
  searchButton: string;
  customRssUrl: string;
  rssPlaceholder: string;
  openChannel: string;
  invalidRssUrl: string;
  offlineBannerDiscover: string;
  loadingChannels: string;
  noSearchResults: string;
  episodesCountShort: (n: number) => string;
  subscribed: string;
  subscribe: string;
  loadingError: string;
  searchError: string;
  countrySelectorTitle: string;
  countrySelectorButton: string;
  countryWorldwide: string;
  countryFilterPlaceholder: string;
  countryActiveHint: (name: string) => string;

  // Resume Section
  continueListeningTitle: string;
  backToHorizontalRow: string;
  mosaicGridTwoCols: string;
  episodesCount: (n: number) => string;
  scrollLeft: string;
  scrollRight: string;
  pause: string;
  resume: string;
  play: string;
  removeFromContinue: string;
  restartEpisode: string;
  clearContinueListening: string;

  // Library / Subscriptions View
  subscriptionsTitle: string;
  subscriptionsSubtitle: (channels: number, offlineCount: number) => string;
  noSubscriptionsTitle: string;
  noSubscriptionsDesc: string;
  browseChannels: string;
  freshEpisodesTitle: string;
  horizontalRow: string;
  listView: string;
  newCountLabel: (n: number) => string;
  listened: string;
  downloadForOffline: string;
  download: string;
  followedChannels: string;

  // Channel Detail View
  channelLoading: string;
  episodesHeading: (n: number) => string;
  filterEpisodesPlaceholder: string;
  loadingEpisodeList: string;
  noMatchingEpisode: string;
  noAudioInFeed: string;
  autoDownloadOn: string;
  autoDownloadOff: string;
  stoppedAt: string;
  addToQueue: string;
  deleteOfflineDownload: string;
  showMoreEpisodes: (n: number) => string;
  showAllEpisodes: (n: number) => string;

  // Episode Detail Modal
  remaining: string;
  showNotes: string;
  noShowNotes: string;
  resumeAt: (time: string) => string;
  queueShort: string;
  deleteShort: string;

  // Playlists View
  playlistsTitle: string;
  playlistsSubtitle: (count: number, size: string) => string;
  newFolderPlaceholder: string;
  folderButton: string;
  thematicFoldersTitle: string;
  automaticLabel: string;
  noDownloadsTitle: string;
  noDownloadsDesc: string;
  customUserFolder: string;
  startFolder: string;
  deleteFolder: string;
  changeFolder: string;
  deleteOfflineFile: string;
  playbackQueueTitle: (n: number) => string;
  clearQueue: string;
  emptyQueueDesc: string;
  moveUp: string;
  moveDown: string;
  removeFromQueue: string;

  // Player Components
  cycleSpeedTitle: string;
  playbackSpeedLabel: (label: string) => string;
  skipForward: string;
  skipBackward: string;
  collapsePlayer: string;
  offlineEpisodeStatus: string;
  onlinePlaybackStatus: string;
  playbackPosition: string;
  nextEpisode: string;
  speedLabel: string;
  speedSliderAria: string;
  decreaseSpeed: string;
  increaseSpeed: string;
  sleepLabel: string;
  sleepTimerButton: string;
  sleepMinutesAria: string;
  endOfEpisodeShort: string;
  endOfEpisode: string;
  endOfEpisodeActive: string;
  sleepOff: string;
  stopSleepTimer: string;
  enableSleepTimer: string;
  disableSleepTimer: string;

  // Thematic Categories
  thematicFolders: Record<string, { name: string; subtitle: string }>;

  // Settings View
  settingsSubtitle: string;
  languageTitle: string;
  languageDesc: string;
  languageAuto: string;
  languageAutoActive: (langName: string) => string;
  permissionsTitle: string;
  permissionsSubtitle: string;
  permissionsRefresh: string;
  storagePermTitle: string;
  storagePermGranted: string;
  storagePermDenied: string;
  storagePermWeb: string;
  batteryPermTitle: string;
  batteryPermGranted: string;
  batteryPermDenied: string;
  batteryPermWeb: string;
  allowButton: string;
  appearanceTitle: string;
  themeStyleLabel: string;
  themeDark: string;
  themeAmoled: string;
  themeLight: string;
  accentColorLabel: string;
  accentNames: Record<AccentColor, string>;
  fontSizeLabel: string;
  fontSizeNames: Record<FontSizeScale, string>;
  densityLabel: string;
  densityComfortable: string;
  densityCompact: string;
  playbackSpeedTitle: string;
  syncStorageTitle: string;
  autoSyncLabel: string;
  everyNHours: (h: number) => string;
  hoursUnit: (h: number) => string;
  lastSyncLabel: (time: string) => string;
  wifiOnlyLabel: string;
  wifiOnlyDesc: string;
  autoDownloadNewLabel: string;
  autoDownloadNewDesc: string;
  maxEpisodesLabel: string;
  maxEpisodesDesc: string;
  nEpisodesOption: (n: number) => string;
  offlineLibrarySizeLabel: string;
  offlineLibrarySizeDesc: (count: number, size: string) => string;
  deleteAllDownloads: string;
  notificationsTitle: string;
  notifyNewEpisodesLabel: string;
  notifyNewEpisodesDesc: string;
  notifyDownloadCompleteLabel: string;
  notifyDownloadCompleteDesc: string;
  notifyLockscreenLabel: string;
  notifyLockscreenDesc: string;
  opmlTitle: string;
  opmlDesc: (count: number) => string;
  opmlImportButton: string;
  opmlExportButton: string;
  androidBuildTitle: string;
  androidBuildDesc: string;
  viewBuildScript: string;
  viewDevDocs: string;
  viewIosBuildScript: string;
  viewIosDocs: string;
  buildScriptModalTitle: string;
  devDocsModalTitle: string;
  iosBuildScriptModalTitle: string;
  iosDocsModalTitle: string;
  downloadFile: string;
  docAvailableRoot: string;
  docOfflineUnavailable: string;
  githubPageTitle: string;
  githubPageDesc: string;
  openGithubButton: string;

  // PWA Install Button
  installShort: string;
  installApp: string;
  installIos: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  gotIt: string;

  // First Launch Modals & Exit Confirm
  storagePromptTitle: string;
  storagePromptSubtitle: string;
  storagePromptBody: string;
  batteryPromptTitle: string;
  batteryPromptSubtitle: string;
  batteryPromptBody: string;
  laterButton: string;
  exitConfirmTitle: string;
  exitConfirmBody: string;
  stayButton: string;
  exitButton: string;

  // Toasts & Runtime Messages
  toastStorageGranted: string;
  toastStorageDeniedLater: string;
  toastBatterySettingsOpened: string;
  toastBackgroundPrefSaved: string;
  toastOfflineNotCached: string;
  toastWifiOnlyError: string;
  toastDownloadFailed: string;
  toastDownloadChunkError: string;
  toastOfflineSaved: (title: string) => string;
  toastDownloadCompleteNotifTitle: string;
  toastDownloadError: string;
  toastUnsubscribed: (title: string) => string;
  toastSubscribed: (title: string) => string;
  toastSubscribeFailed: string;
  toastNewEpisodesArrived: (count: number) => string;
  toastAllChannelsUpToDate: string;
  toastPlaybackError: string;
  toastNotDownloadedOffline: string;
  toastOfflineAudioMissing: string;
  toastSleepEndedEpisode: string;
  toastBackAgainToExit: string;
  toastSleepExpired: string;
  toastSleepEndOfEpSet: string;
  toastSleepMinutesSet: (m: number) => string;
  toastSleepCancelled: string;
  toastAddedToQueue: (title: string) => string;
  toastFolderPlaybackStarted: (count: number) => string;
  toastDownloadDeleted: string;
  toastAllDownloadsDeleted: string;
  toastMovedToFolder: string;
  toastFolderCreated: (name: string) => string;
  toastOpmlExportedPath: (count: number, path: string) => string;
  toastOpmlExported: (count: number) => string;
  toastOpmlNoChannels: string;
  toastOpmlImporting: (count: number) => string;
  toastOpmlImported: (count: number) => string;
  toastOpmlImportError: string;
  toastOpmlPickError: string;
  toastRemovedFromContinue: string;
  toastClearedContinueListening: string;
  toastRestartedEpisode: string;
}

const EN: Translations = {
  navDiscover: 'Discover',
  navSubscriptions: 'Subscriptions',
  navPlaylists: 'Playlists',
  navSettings: 'Settings',
  offlineModeActive: 'Offline mode active',
  close: 'Close',
  closeNotification: 'Dismiss notification',
  back: 'Back',
  refresh: 'Refresh',

  catFeatured: 'Featured',
  catTech: 'Technology',
  catScience: 'Science',
  catBusiness: 'Business',
  catCulture: 'Culture',
  catNews: 'News',
  catHealth: 'Health',

  searchPlaceholder: 'Search podcasts or topics...',
  searchButton: 'Search',
  customRssUrl: 'Custom RSS URL',
  rssPlaceholder: 'https://example.com/podcast/feed.xml',
  openChannel: 'Open Channel',
  invalidRssUrl: 'Please enter a valid http:// or https:// RSS URL.',
  offlineBannerDiscover:
    'You are offline. Searching new podcasts requires an internet connection, but you can listen to downloaded episodes in Playlists anytime.',
  loadingChannels: 'Loading podcast channels...',
  noSearchResults: 'No matching podcasts found. Try another keyword or add an RSS URL directly.',
  episodesCountShort: (n) => `${n} eps`,
  subscribed: 'Subscribed',
  subscribe: 'Subscribe',
  loadingError: 'Failed to load',
  searchError: 'Search error',
  countrySelectorTitle: 'Podcast Country / Region',
  countrySelectorButton: 'Select country',
  countryWorldwide: 'Worldwide',
  countryFilterPlaceholder: 'Filter countries...',
  countryActiveHint: (name) => `Region: ${name}`,

  continueListeningTitle: 'Continue Listening',
  backToHorizontalRow: 'Back to horizontal row',
  mosaicGridTwoCols: 'Mosaic grid (2 columns)',
  episodesCount: (n) => `${n} ${n === 1 ? 'ep' : 'eps'}`,
  scrollLeft: 'Scroll left',
  scrollRight: 'Scroll right',
  pause: 'Pause',
  resume: 'Resume',
  play: 'Play',
  removeFromContinue: 'Remove from Continue Listening',
  restartEpisode: 'Restart from 0:00',
  clearContinueListening: 'Clear all',

  subscriptionsTitle: 'Subscriptions',
  subscriptionsSubtitle: (channels, offlineCount) =>
    `${channels} followed ${channels === 1 ? 'channel' : 'channels'} · ${offlineCount} offline ${offlineCount === 1 ? 'episode' : 'episodes'}`,
  noSubscriptionsTitle: 'No subscriptions yet',
  noSubscriptionsDesc:
    'Search for your favorite shows on the Discover tab, or import your existing list using OPML import in Settings.',
  browseChannels: 'Browse Channels',
  freshEpisodesTitle: 'Fresh Episodes',
  horizontalRow: 'Horizontal row',
  listView: 'List view',
  newCountLabel: (n) => `${n} new`,
  listened: 'Played',
  downloadForOffline: 'Download for offline listening',
  download: 'Download',
  followedChannels: 'Followed Channels',

  channelLoading: 'Loading channel...',
  episodesHeading: (n) => `Episodes (${n})`,
  filterEpisodesPlaceholder: 'Filter episodes...',
  loadingEpisodeList: 'Loading episodes...',
  noMatchingEpisode: 'No episodes match your filter.',
  noAudioInFeed: 'No playable audio episodes found in this RSS feed.',
  autoDownloadOn: 'Auto-download: On',
  autoDownloadOff: 'Auto-download: Off',
  stoppedAt: 'Paused at',
  addToQueue: 'Add to queue',
  deleteOfflineDownload: 'Delete offline download',
  showMoreEpisodes: (n) => `Show ${n} more episodes`,
  showAllEpisodes: (n) => `Show all (${n})`,

  remaining: 'Remaining',
  showNotes: 'Show Notes',
  noShowNotes: 'No episode description was provided by this podcast feed.',
  resumeAt: (time) => `Resume (${time})`,
  queueShort: 'Queue',
  deleteShort: 'Delete',

  playlistsTitle: 'Playlists & Folders',
  playlistsSubtitle: (count, size) => `${count} offline episodes · ${size} used`,
  newFolderPlaceholder: 'New custom folder...',
  folderButton: 'Folder',
  thematicFoldersTitle: 'Thematic Offline Folders',
  automaticLabel: 'Automatic',
  noDownloadsTitle: 'No offline episodes downloaded yet',
  noDownloadsDesc:
    'Download episodes from any channel and Earful will automatically organize them into thematic folders for offline listening.',
  customUserFolder: 'Custom user folder',
  startFolder: 'Play',
  deleteFolder: 'Delete folder',
  changeFolder: 'Change folder',
  deleteOfflineFile: 'Delete offline file',
  playbackQueueTitle: (n) => `Up Next (${n})`,
  clearQueue: 'Clear',
  emptyQueueDesc:
    'Your playback queue is empty. Tap the "Add to queue" icon on any episode or start a thematic folder.',
  moveUp: 'Move up',
  moveDown: 'Move down',
  removeFromQueue: 'Remove from queue',

  cycleSpeedTitle: 'Cycle playback speed',
  playbackSpeedLabel: (label) => `Playback speed: ${label}`,
  skipForward: 'Skip forward',
  skipBackward: 'Skip backward',
  collapsePlayer: 'Collapse player',
  offlineEpisodeStatus: 'Offline downloaded episode',
  onlinePlaybackStatus: 'Streaming online',
  playbackPosition: 'Playback position',
  nextEpisode: 'Next',
  speedLabel: 'Speed',
  speedSliderAria: 'Playback speed (0.5x to 2.5x)',
  decreaseSpeed: 'Decrease speed',
  increaseSpeed: 'Increase speed',
  sleepLabel: 'Sleep',
  sleepTimerButton: 'Sleep Timer',
  sleepMinutesAria: 'Sleep timer in minutes (Off to 2 hours)',
  endOfEpisodeShort: 'End of ep.',
  endOfEpisode: 'End of episode',
  endOfEpisodeActive: 'End of ep. on',
  sleepOff: 'Off',
  stopSleepTimer: 'Stop timer',
  enableSleepTimer: 'Enable sleep timer',
  disableSleepTimer: 'Disable sleep timer',

  thematicFolders: {
    tech: { name: 'Tech & Science', subtitle: 'Software, AI, science and innovation' },
    news: { name: 'News & Society', subtitle: 'Daily news, politics, economy and commentary' },
    business: { name: 'Business & Finance', subtitle: 'Startups, investing, careers and markets' },
    culture: { name: 'Culture & History', subtitle: 'Arts, cinema, books, music and history' },
    health: { name: 'Health & Lifestyle', subtitle: 'Psychology, sports, nutrition and wellness' },
    other: { name: 'General & Other', subtitle: 'Mixed-topic and uncategorized offline episodes' },
  },

  settingsSubtitle: 'Preferences, appearance and storage',
  languageTitle: 'App Language',
  languageDesc: 'Automatically matches your device system language (English if unsupported).',
  languageAuto: 'Automatic',
  languageAutoActive: (langName) => `Active system language: ${langName}`,
  permissionsTitle: 'Check Permissions',
  permissionsSubtitle: 'Required for downloads, OPML files and background playback',
  permissionsRefresh: 'Re-check permissions',
  storagePermTitle: 'Storage Access',
  storagePermGranted: 'Granted — downloads and OPML saving active',
  storagePermDenied: 'Not granted',
  storagePermWeb: 'Web browser — can be allowed for local saving',
  batteryPermTitle: 'Disable Battery Optimization (Background Play)',
  batteryPermGranted: 'Granted — plays continuously with screen locked',
  batteryPermDenied: 'Battery optimization restriction is active',
  batteryPermWeb: 'Web mode — configurable in Android APK',
  allowButton: 'Allow',
  appearanceTitle: 'Appearance & Theme',
  themeStyleLabel: 'Theme Style',
  themeDark: 'Dark',
  themeAmoled: 'AMOLED Black',
  themeLight: 'Light',
  accentColorLabel: 'Accent Color',
  accentNames: {
    sky: 'Cyan',
    amber: 'Amber',
    emerald: 'Emerald',
    indigo: 'Cobalt',
    rose: 'Coral',
  },
  fontSizeLabel: 'Font Size',
  fontSizeNames: {
    sm: 'Small',
    md: 'Normal',
    lg: 'Large',
    xl: 'Extra Large',
  },
  densityLabel: 'Layout Density',
  densityComfortable: 'Comfortable',
  densityCompact: 'Compact',
  playbackSpeedTitle: 'Playback Speed',
  syncStorageTitle: 'Sync, Downloads & Storage',
  autoSyncLabel: 'Auto-sync fresh episodes',
  everyNHours: (h) => `Every ${h}h`,
  hoursUnit: (h) => `${h}h`,
  lastSyncLabel: (time) => `Last sync: ${time}`,
  wifiOnlyLabel: 'Download over Wi-Fi only',
  wifiOnlyDesc: 'Protects mobile data by warning before cellular downloads.',
  autoDownloadNewLabel: 'Auto-download new episodes',
  autoDownloadNewDesc: 'Automatically saves the latest episode on subscribed channels.',
  maxEpisodesLabel: 'Max stored episodes per channel',
  maxEpisodesDesc: 'Number of offline episodes kept by automatic downloads.',
  nEpisodesOption: (n) => `${n} ${n === 1 ? 'episode' : 'episodes'}`,
  offlineLibrarySizeLabel: 'Offline audio storage',
  offlineLibrarySizeDesc: (count, size) => `${count} saved episodes · ${size}`,
  deleteAllDownloads: 'Delete all downloads',
  notificationsTitle: 'Notifications & Controls',
  notifyNewEpisodesLabel: 'New episode alerts',
  notifyNewEpisodesDesc: 'System notification when a followed channel publishes a new episode.',
  notifyDownloadCompleteLabel: 'Download complete alert',
  notifyDownloadCompleteDesc: 'Notify when an episode finishes saving for offline use.',
  notifyLockscreenLabel: 'Lockscreen & Notification Controls',
  notifyLockscreenDesc: 'Show playback controls in the notification shade, lockscreen, and Bluetooth devices.',
  opmlTitle: 'OPML Import & Export',
  opmlDesc: (count) =>
    `Bring your subscriptions from other apps (AntennaPod, Pocket Casts, Apple Podcasts) or create a standard OPML backup (${count} channels).`,
  opmlImportButton: 'Import OPML File',
  opmlExportButton: 'Export Subscriptions (.opml)',
  androidBuildTitle: 'Android APK & iOS IPA Builds',
  androidBuildDesc: 'Capacitor packaging for Android (.apk), iOS (.ipa) and GitHub Actions workflow.',
  viewBuildScript: 'build.sh (Android)',
  viewDevDocs: 'SETUP_ANDROID_DEV.md',
  viewIosBuildScript: 'build-ios.sh (iOS)',
  viewIosDocs: 'SETUP_IOS_DEV.md (GitHub IPA)',
  buildScriptModalTitle: 'build.sh — Android APK Build Script',
  devDocsModalTitle: 'Android Developer Documentation',
  iosBuildScriptModalTitle: 'build-ios.sh — iOS IPA Build Script',
  iosDocsModalTitle: 'iOS & GitHub Actions IPA Guide',
  downloadFile: 'Download file',
  docAvailableRoot: 'This file is available in the project root directory.',
  docOfflineUnavailable: 'Viewing this file is unavailable in offline mode.',
  githubPageTitle: 'GitHub Repository',
  githubPageDesc: 'Source code, documentation, and releases on GitHub.',
  openGithubButton: 'Open on GitHub',

  installShort: 'Install',
  installApp: 'Install App',
  installIos: 'Install on iOS',
  installIosTitle: 'Install on iPhone / iPad',
  installIosStep1: 'Tap the Share icon in the Safari bottom bar.',
  installIosStep2: 'Scroll down and tap Add to Home Screen.',
  gotIt: 'Got it',

  storagePromptTitle: 'Allow Storage Access',
  storagePromptSubtitle: 'Offline downloads & OPML files',
  storagePromptBody:
    'To download episodes to your device and import or export OPML subscription files, Earful asks permission to access device storage.',
  batteryPromptTitle: 'Allow Background Playback',
  batteryPromptSubtitle: 'Disable battery optimization',
  batteryPromptBody:
    'To keep podcasts playing smoothly while the screen is locked or in the background, allow unrestricted battery usage. You can also change this anytime in Settings.',
  laterButton: 'Later',
  exitConfirmTitle: 'Exit App',
  exitConfirmBody: 'Are you sure you want to exit Earful?',
  stayButton: 'Stay',
  exitButton: 'Exit',

  toastStorageGranted: 'Storage access granted.',
  toastStorageDeniedLater: 'You can enable storage access later in Settings.',
  toastBatterySettingsOpened: 'Battery settings opened — allow unrestricted background usage.',
  toastBackgroundPrefSaved: 'Background playback preference saved.',
  toastOfflineNotCached: 'Channel cannot be loaded offline without prior cache.',
  toastWifiOnlyError: 'Wi-Fi-only download is enabled. Turn it off in Settings for mobile data.',
  toastDownloadFailed: 'Failed to download audio file.',
  toastDownloadChunkError: 'Error occurred while downloading.',
  toastOfflineSaved: (title) => `Saved offline: ${title}`,
  toastDownloadCompleteNotifTitle: 'Download complete — Earful',
  toastDownloadError: 'Download error',
  toastUnsubscribed: (title) => `Unsubscribed: ${title}`,
  toastSubscribed: (title) => `Subscribed: ${title}`,
  toastSubscribeFailed: 'Subscription failed',
  toastNewEpisodesArrived: (count) => `${count} new ${count === 1 ? 'episode' : 'episodes'} arrived.`,
  toastAllChannelsUpToDate: 'All channels are up to date.',
  toastPlaybackError: 'Failed to play audio file.',
  toastNotDownloadedOffline: 'This episode is not downloaded for offline playback.',
  toastOfflineAudioMissing: 'Offline audio file not found.',
  toastSleepEndedEpisode: 'Sleep timer: stopped at end of episode.',
  toastBackAgainToExit: 'Swipe back again to exit.',
  toastSleepExpired: 'Sleep timer finished — playback paused.',
  toastSleepEndOfEpSet: 'Sleep timer: will pause at end of episode.',
  toastSleepMinutesSet: (m) => `Sleep timer set for ${m} min.`,
  toastSleepCancelled: 'Sleep timer turned off.',
  toastAddedToQueue: (title) => `Added to queue: ${title}`,
  toastFolderPlaybackStarted: (count) => `Folder playback started (${count} episodes).`,
  toastDownloadDeleted: 'Offline download deleted.',
  toastAllDownloadsDeleted: 'All offline downloads deleted.',
  toastMovedToFolder: 'Episode moved to selected folder.',
  toastFolderCreated: (name) => `Folder created: ${name}`,
  toastOpmlExportedPath: (count, path) => `${count} channels exported (${path}).`,
  toastOpmlExported: (count) => `${count} channels exported to OPML file.`,
  toastOpmlNoChannels: 'No podcast channels found in the selected OPML file.',
  toastOpmlImporting: (count) => `Importing ${count} channels...`,
  toastOpmlImported: (count) => `${count} new channels imported from OPML.`,
  toastOpmlImportError: 'OPML import error',
  toastOpmlPickError: 'Could not read the selected file.',
  toastRemovedFromContinue: 'Removed from unfinished episodes.',
  toastClearedContinueListening: 'Cleared all unfinished episodes.',
  toastRestartedEpisode: 'Restarted from 0:00.',
};

const DE: Translations = {
  navDiscover: 'Entdecken',
  navSubscriptions: 'Abos',
  navPlaylists: 'Listen',
  navSettings: 'Einstellungen',
  offlineModeActive: 'Offline-Modus aktiv',
  close: 'Schließen',
  closeNotification: 'Hinweis schließen',
  back: 'Zurück',
  refresh: 'Aktualisieren',

  catFeatured: 'Empfohlen',
  catTech: 'Technologie',
  catScience: 'Wissenschaft',
  catBusiness: 'Wirtschaft',
  catCulture: 'Kultur',
  catNews: 'Nachrichten',
  catHealth: 'Gesundheit',

  searchPlaceholder: 'Podcasts oder Themen suchen...',
  searchButton: 'Suchen',
  customRssUrl: 'Eigene RSS-URL',
  rssPlaceholder: 'https://beispiel.de/podcast/feed.xml',
  openChannel: 'Kanal öffnen',
  invalidRssUrl: 'Bitte gib eine gültige http:// oder https:// RSS-Adresse ein.',
  offlineBannerDiscover:
    'Du bist offline. Für die Suche neuer Podcasts ist Internet erforderlich; heruntergeladene Folgen findest du jederzeit unter Listen.',
  loadingChannels: 'Podcast-Kanäle werden geladen...',
  noSearchResults: 'Keine Treffer gefunden. Versuche einen anderen Begriff oder füge eine RSS-URL hinzu.',
  episodesCountShort: (n) => `${n} Folgen`,
  subscribed: 'Abonniert',
  subscribe: 'Abonnieren',
  loadingError: 'Ladefehler',
  searchError: 'Suchfehler',
  countrySelectorTitle: 'Podcast-Land / Region',
  countrySelectorButton: 'Land auswählen',
  countryWorldwide: 'Weltweit',
  countryFilterPlaceholder: 'Land suchen...',
  countryActiveHint: (name) => `Region: ${name}`,

  continueListeningTitle: 'Weiterspielen',
  backToHorizontalRow: 'Zur horizontalen Reihe',
  mosaicGridTwoCols: 'Mosaikansicht (2 Spalten)',
  episodesCount: (n) => `${n} ${n === 1 ? 'Folge' : 'Folgen'}`,
  scrollLeft: 'Nach links scrollen',
  scrollRight: 'Nach rechts scrollen',
  pause: 'Pause',
  resume: 'Fortsetzen',
  play: 'Abspielen',
  removeFromContinue: 'Aus Weiterspielen entfernen',
  restartEpisode: 'Ab 0:00 neu starten',
  clearContinueListening: 'Alle löschen',

  subscriptionsTitle: 'Abonnements',
  subscriptionsSubtitle: (channels, offlineCount) =>
    `${channels} abonnierte ${channels === 1 ? 'Kanal' : 'Kanäle'} · ${offlineCount} offline`,
  noSubscriptionsTitle: 'Noch keine Abonnements',
  noSubscriptionsDesc:
    'Suche unter Entdecken nach deinen Lieblingssendungen oder importiere deine Liste per OPML in den Einstellungen.',
  browseChannels: 'Kanäle durchsuchen',
  freshEpisodesTitle: 'Neue Folgen',
  horizontalRow: 'Horizontale Reihe',
  listView: 'Listenansicht',
  newCountLabel: (n) => `${n} neu`,
  listened: 'Gehört',
  downloadForOffline: 'Für Offline-Wiedergabe laden',
  download: 'Laden',
  followedChannels: 'Abonnierte Kanäle',

  channelLoading: 'Kanal wird geladen...',
  episodesHeading: (n) => `Folgen (${n})`,
  filterEpisodesPlaceholder: 'Folgen durchsuchen...',
  loadingEpisodeList: 'Folgenliste wird geladen...',
  noMatchingEpisode: 'Keine passende Folge gefunden.',
  noAudioInFeed: 'Keine abspielbaren Audiodateien in diesem RSS-Feed.',
  autoDownloadOn: 'Auto-Download: Ein',
  autoDownloadOff: 'Auto-Download: Aus',
  stoppedAt: 'Pausiert bei',
  addToQueue: 'Zur Warteschlange',
  deleteOfflineDownload: 'Offline-Download löschen',
  showMoreEpisodes: (n) => `Weitere ${n} Folgen anzeigen`,
  showAllEpisodes: (n) => `Alle anzeigen (${n})`,

  remaining: 'Verbleibend',
  showNotes: 'Folgenbeschreibung',
  noShowNotes: 'Für diese Folge wurde keine Beschreibung bereitgestellt.',
  resumeAt: (time) => `Fortsetzen (${time})`,
  queueShort: 'Warteschlange',
  deleteShort: 'Löschen',

  playlistsTitle: 'Wiedergabelisten & Ordner',
  playlistsSubtitle: (count, size) => `${count} Offline-Folgen · ${size} Speicher`,
  newFolderPlaceholder: 'Neuer Ordner...',
  folderButton: 'Ordner',
  thematicFoldersTitle: 'Thematische Offline-Ordner',
  automaticLabel: 'Automatisch',
  noDownloadsTitle: 'Noch keine Offline-Folgen geladen',
  noDownloadsDesc:
    'Lade Folgen beliebiger Kanäle herunter, und Earful sortiert sie automatisch in thematische Ordner ein.',
  customUserFolder: 'Eigener Benutzerordner',
  startFolder: 'Starten',
  deleteFolder: 'Ordner löschen',
  changeFolder: 'Ordner ändern',
  deleteOfflineFile: 'Offline-Datei löschen',
  playbackQueueTitle: (n) => `Warteschlange (${n})`,
  clearQueue: 'Leeren',
  emptyQueueDesc:
    'Die Warteschlange ist leer. Tippe bei einer Folge auf „Zur Warteschlange“ oder starte einen Ordner.',
  moveUp: 'Nach oben',
  moveDown: 'Nach unten',
  removeFromQueue: 'Aus Warteschlange entfernen',

  cycleSpeedTitle: 'Wiedergabegeschwindigkeit wechseln',
  playbackSpeedLabel: (label) => `Geschwindigkeit: ${label}`,
  skipForward: 'Vorspulen',
  skipBackward: 'Zurückspulen',
  collapsePlayer: 'Player minimieren',
  offlineEpisodeStatus: 'Offline gespeicherte Folge',
  onlinePlaybackStatus: 'Online-Wiedergabe',
  playbackPosition: 'Wiedergabeposition',
  nextEpisode: 'Nächste',
  speedLabel: 'Tempo',
  speedSliderAria: 'Wiedergabegeschwindigkeit (0,5x bis 2,5x)',
  decreaseSpeed: 'Tempo verringern',
  increaseSpeed: 'Tempo erhöhen',
  sleepLabel: 'Timer',
  sleepTimerButton: 'Sleep-Timer',
  sleepMinutesAria: 'Sleep-Timer in Minuten (Aus bis 2 Stunden)',
  endOfEpisodeShort: 'Folgenende',
  endOfEpisode: 'Folgenende',
  endOfEpisodeActive: 'Ende aktiv',
  sleepOff: 'Aus',
  stopSleepTimer: 'Timer stoppen',
  enableSleepTimer: 'Sleep-Timer aktivieren',
  disableSleepTimer: 'Sleep-Timer deaktivieren',

  thematicFolders: {
    tech: { name: 'Technik & Wissenschaft', subtitle: 'Software, KI, Wissenschaft & Innovation' },
    news: { name: 'Nachrichten & Politik', subtitle: 'Tagesnews, Politik, Wirtschaft & Gesellschaft' },
    business: { name: 'Wirtschaft & Finanzen', subtitle: 'Business, Geldanlage, Karriere & Märkte' },
    culture: { name: 'Kultur & Geschichte', subtitle: 'Kunst, Film, Bücher, Musik & Geschichte' },
    health: { name: 'Gesundheit & Lifestyle', subtitle: 'Psychologie, Sport, Ernährung & Achtsamkeit' },
    other: { name: 'Allgemein & Sonstiges', subtitle: 'Gemischte und nicht kategorisierte Folgen' },
  },

  settingsSubtitle: 'Einstellungen, Design & Speicherverwaltung',
  languageTitle: 'App-Sprache',
  languageDesc: 'Passt sich automatisch an die Systemsprache an (sonst Englisch).',
  languageAuto: 'Automatisch',
  languageAutoActive: (langName) => `Aktive Systemsprache: ${langName}`,
  permissionsTitle: 'Berechtigungen prüfen',
  permissionsSubtitle: 'Für Downloads, OPML-Dateien & Hintergrundwiedergabe',
  permissionsRefresh: 'Berechtigungen neu prüfen',
  storagePermTitle: 'Speicherzugriff',
  storagePermGranted: 'Erlaubt — Downloads und OPML-Export aktiv',
  storagePermDenied: 'Nicht erlaubt',
  storagePermWeb: 'Webbrowser — für lokales Speichern erlaubbar',
  batteryPermTitle: 'Akku-Optimierung deaktivieren (Hintergrundbetrieb)',
  batteryPermGranted: 'Erlaubt — spielt auch bei gesperrtem Bildschirm weiter',
  batteryPermDenied: 'Akku-Beschränkung ist aktiv',
  batteryPermWeb: 'Web-Modus — in Android-APK konfigurierbar',
  allowButton: 'Erlauben',
  appearanceTitle: 'Erscheinungsbild & Design',
  themeStyleLabel: 'Design-Modus',
  themeDark: 'Dunkel',
  themeAmoled: 'AMOLED Schwarz',
  themeLight: 'Hell',
  accentColorLabel: 'Akzentfarbe',
  accentNames: {
    sky: 'Cyan',
    amber: 'Bernstein',
    emerald: 'Smaragd',
    indigo: 'Kobalt',
    rose: 'Koralle',
  },
  fontSizeLabel: 'Schriftgröße',
  fontSizeNames: {
    sm: 'Klein',
    md: 'Normal',
    lg: 'Groß',
    xl: 'Sehr groß',
  },
  densityLabel: 'Layout-Dichte',
  densityComfortable: 'Komfortabel',
  densityCompact: 'Kompakt',
  playbackSpeedTitle: 'Wiedergabegeschwindigkeit',
  syncStorageTitle: 'Synchronisierung, Downloads & Speicher',
  autoSyncLabel: 'Neue Folgen automatisch prüfen',
  everyNHours: (h) => `Alle ${h} Std.`,
  hoursUnit: (h) => `${h}h`,
  lastSyncLabel: (time) => `Zuletzt: ${time}`,
  wifiOnlyLabel: 'Nur über WLAN herunterladen',
  wifiOnlyDesc: 'Schützt mobiles Datenvolumen vor unbeabsichtigten Downloads.',
  autoDownloadNewLabel: 'Neue Folgen automatisch laden',
  autoDownloadNewDesc: 'Speichert automatisch die neueste Folge abonnierter Kanäle.',
  maxEpisodesLabel: 'Max. gespeicherte Folgen pro Kanal',
  maxEpisodesDesc: 'Anzahl der Folgen, die automatisch offline behalten werden.',
  nEpisodesOption: (n) => `${n} ${n === 1 ? 'Folge' : 'Folgen'}`,
  offlineLibrarySizeLabel: 'Offline-Audiospeicher',
  offlineLibrarySizeDesc: (count, size) => `${count} gespeicherte Folgen · ${size}`,
  deleteAllDownloads: 'Alle Downloads löschen',
  notificationsTitle: 'Benachrichtigungen & Steuerung',
  notifyNewEpisodesLabel: 'Hinweise zu neuen Folgen',
  notifyNewEpisodesDesc: 'Systemmeldung, wenn ein abonnierter Kanal etwas Neues veröffentlicht.',
  notifyDownloadCompleteLabel: 'Download abgeschlossen',
  notifyDownloadCompleteDesc: 'Hinweis nach Abschluss eines Offline-Downloads.',
  notifyLockscreenLabel: 'Sperrbildschirm- & Benachrichtigungssteuerung',
  notifyLockscreenDesc: 'Mediensteuerung in der Benachrichtigungsleiste, auf dem Sperrbildschirm und per Bluetooth.',
  opmlTitle: 'OPML Import & Export',
  opmlDesc: (count) =>
    `Importiere deine Abos aus anderen Apps (AntennaPod, Pocket Casts, Apple Podcasts) oder erstelle ein OPML-Backup (${count} Kanäle).`,
  opmlImportButton: 'OPML-Datei importieren',
  opmlExportButton: 'Abos exportieren (.opml)',
  androidBuildTitle: 'Android APK & iOS IPA Builds',
  androidBuildDesc: 'Capacitor-Paketierung für Android (.apk), iOS (.ipa) & GitHub Actions.',
  viewBuildScript: 'build.sh (Android)',
  viewDevDocs: 'SETUP_ANDROID_DEV.md',
  viewIosBuildScript: 'build-ios.sh (iOS)',
  viewIosDocs: 'SETUP_IOS_DEV.md (GitHub IPA)',
  buildScriptModalTitle: 'build.sh — Android APK Build-Skript',
  devDocsModalTitle: 'Android-Entwicklerdokumentation',
  iosBuildScriptModalTitle: 'build-ios.sh — iOS IPA Build-Skript',
  iosDocsModalTitle: 'iOS & GitHub Actions IPA-Anleitung',
  downloadFile: 'Datei herunterladen',
  docAvailableRoot: 'Diese Datei befindet sich im Projektstammverzeichnis.',
  docOfflineUnavailable: 'Offline nicht verfügbar.',
  githubPageTitle: 'GitHub-Seite',
  githubPageDesc: 'Quellcode, Dokumentation und Releases auf GitHub.',
  openGithubButton: 'Auf GitHub öffnen',

  installShort: 'Installieren',
  installApp: 'App installieren',
  installIos: 'Unter iOS installieren',
  installIosTitle: 'Auf iPhone / iPad installieren',
  installIosStep1: 'Tippe unten in Safari auf das Teilen-Symbol.',
  installIosStep2: 'Scrolle nach unten und wähle Zum Home-Bildschirm.',
  gotIt: 'Verstanden',

  storagePromptTitle: 'Speicherzugriff erlauben',
  storagePromptSubtitle: 'Downloads & OPML-Dateien verwalten',
  storagePromptBody:
    'Um Folgen offline zu speichern und OPML-Dateien zu importieren oder exportieren, benötigt Earful Zugriff auf den Gerätespeicher.',
  batteryPromptTitle: 'Hintergrundwiedergabe erlauben',
  batteryPromptSubtitle: 'Akku-Optimierung deaktivieren',
  batteryPromptBody:
    'Damit Podcasts auch bei gesperrtem Bildschirm ohne Unterbrechung weiterlaufen, erlaube unbegrenzte Hintergrundnutzung. Du kannst dies später jederzeit in den Einstellungen ändern.',
  laterButton: 'Später',
  exitConfirmTitle: 'App beenden',
  exitConfirmBody: 'Möchtest du Earful wirklich beenden?',
  stayButton: 'Bleiben',
  exitButton: 'Beenden',

  toastStorageGranted: 'Speicherzugriff erlaubt.',
  toastStorageDeniedLater: 'Du kannst den Speicherzugriff später in den Einstellungen erlauben.',
  toastBatterySettingsOpened: 'Akku-Einstellungen geöffnet — bitte uneingeschränkte Nutzung wählen.',
  toastBackgroundPrefSaved: 'Einstellung für Hintergrundwiedergabe gespeichert.',
  toastOfflineNotCached: 'Dieser Kanal ist offline ohne Cache nicht verfügbar.',
  toastWifiOnlyError: 'Nur-WLAN-Download aktiv. Für mobile Daten in den Einstellungen ändern.',
  toastDownloadFailed: 'Audiodatei konnte nicht heruntergeladen werden.',
  toastDownloadChunkError: 'Fehler beim Herunterladen.',
  toastOfflineSaved: (title) => `Offline gespeichert: ${title}`,
  toastDownloadCompleteNotifTitle: 'Download abgeschlossen — Earful',
  toastDownloadError: 'Downloadfehler',
  toastUnsubscribed: (title) => `Deabonniert: ${title}`,
  toastSubscribed: (title) => `Abonniert: ${title}`,
  toastSubscribeFailed: 'Abonnieren fehlgeschlagen',
  toastNewEpisodesArrived: (count) => `${count} neue ${count === 1 ? 'Folge' : 'Folgen'} verfügbar.`,
  toastAllChannelsUpToDate: 'Alle Kanäle sind aktuell.',
  toastPlaybackError: 'Audiodatei konnte nicht abgespielt werden.',
  toastNotDownloadedOffline: 'Diese Folge ist nicht für Offline-Wiedergabe gespeichert.',
  toastOfflineAudioMissing: 'Offline-Audiodatei nicht gefunden.',
  toastSleepEndedEpisode: 'Sleep-Timer: Am Ende der Folge gestoppt.',
  toastBackAgainToExit: 'Zum Beenden erneut zurückwischen.',
  toastSleepExpired: 'Sleep-Timer abgelaufen — Wiedergabe gestoppt.',
  toastSleepEndOfEpSet: 'Sleep-Timer: Stoppt am Ende dieser Folge.',
  toastSleepMinutesSet: (m) => `Sleep-Timer auf ${m} Min. gestellt.`,
  toastSleepCancelled: 'Sleep-Timer ausgeschaltet.',
  toastAddedToQueue: (title) => `Zur Warteschlange hinzugefügt: ${title}`,
  toastFolderPlaybackStarted: (count) => `Ordner-Wiedergabe gestartet (${count} Folgen).`,
  toastDownloadDeleted: 'Offline-Download gelöscht.',
  toastAllDownloadsDeleted: 'Alle Offline-Downloads gelöscht.',
  toastMovedToFolder: 'Folge in den gewählten Ordner verschoben.',
  toastFolderCreated: (name) => `Ordner erstellt: ${name}`,
  toastOpmlExportedPath: (count, path) => `${count} Kanäle exportiert (${path}).`,
  toastOpmlExported: (count) => `${count} Kanäle als OPML exportiert.`,
  toastOpmlNoChannels: 'Keine Podcast-Kanäle in der OPML-Datei gefunden.',
  toastOpmlImporting: (count) => `${count} Kanäle werden importiert...`,
  toastOpmlImported: (count) => `${count} neue Kanäle aus OPML importiert.`,
  toastOpmlImportError: 'OPML-Importfehler',
  toastOpmlPickError: 'Die ausgewählte Datei konnte nicht gelesen werden.',
  toastRemovedFromContinue: 'Aus den angefangenen Folgen entfernt.',
  toastClearedContinueListening: 'Alle angefangenen Folgen entfernt.',
  toastRestartedEpisode: 'Ab 0:00 neu gestartet.',
};

const HU: Translations = {
  navDiscover: 'Felfedezés',
  navSubscriptions: 'Feliratkozások',
  navPlaylists: 'Listák',
  navSettings: 'Beállítások',
  offlineModeActive: 'Offline mód aktív',
  close: 'Bezárás',
  closeNotification: 'Értesítés bezárása',
  back: 'Vissza',
  refresh: 'Frissítés',

  catFeatured: 'Kiemelt',
  catTech: 'Technológia',
  catScience: 'Tudomány',
  catBusiness: 'Üzlet',
  catCulture: 'Kultúra',
  catNews: 'Hírek',
  catHealth: 'Egészség',

  searchPlaceholder: 'Keresés csatornára vagy témára...',
  searchButton: 'Keresés',
  customRssUrl: 'Egyéni RSS URL',
  rssPlaceholder: 'https://pelda.hu/podcast/feed.xml',
  openChannel: 'Csatorna megnyitása',
  invalidRssUrl: 'Adj meg egy érvényes http:// vagy https:// RSS címet.',
  offlineBannerDiscover:
    'Offline módban vagy. Új csatornák kereséséhez internetkapcsolat szükséges, de a letöltött adásaidat a Listák fülön bármikor meghallgathatod.',
  loadingChannels: 'Podcast csatornák betöltése...',
  noSearchResults: 'Nincs találat a keresésre. Próbálj más kulcsszót vagy adj hozzá közvetlenül RSS linket.',
  episodesCountShort: (n) => `${n} adás`,
  subscribed: 'Feliratkozva',
  subscribe: 'Feliratkozás',
  loadingError: 'Betöltési hiba',
  searchError: 'Keresési hiba',
  countrySelectorTitle: 'Podcast ország / régió',
  countrySelectorButton: 'Ország kiválasztása',
  countryWorldwide: 'Világszerte',
  countryFilterPlaceholder: 'Ország keresése...',
  countryActiveHint: (name) => `Régió: ${name}`,

  continueListeningTitle: 'Folytatás — Félbehagyott adások',
  backToHorizontalRow: 'Vissza a vízszintes sorhoz',
  mosaicGridTwoCols: 'Mozaik nézet (2 oszlop)',
  episodesCount: (n) => `${n} adás`,
  scrollLeft: 'Görgetés balra',
  scrollRight: 'Görgetés jobbra',
  pause: 'Szünet',
  resume: 'Folytatás',
  play: 'Lejátszás',
  removeFromContinue: 'Eltávolítás a folytatásból',
  restartEpisode: 'Újraindítás elölről',
  clearContinueListening: 'Összes törlése',

  subscriptionsTitle: 'Feliratkozások',
  subscriptionsSubtitle: (channels, offlineCount) =>
    `${channels} követett csatorna · ${offlineCount} offline epizód`,
  noSubscriptionsTitle: 'Még nincs feliratkozásod',
  noSubscriptionsDesc:
    'Keress rá kedvenc műsoraidra a Felfedezés fülön, vagy importáld meglévő listádat a Beállításokban található OPML importálóval.',
  browseChannels: 'Csatornák böngészése',
  freshEpisodesTitle: 'Friss adások',
  horizontalRow: 'Vízszintes sor',
  listView: 'Listanézet',
  newCountLabel: (n) => `${n} új`,
  listened: 'Meghallgatva',
  downloadForOffline: 'Letöltés offline hallgatáshoz',
  download: 'Letöltés',
  followedChannels: 'Követett csatornák',

  channelLoading: 'Csatorna betöltése...',
  episodesHeading: (n) => `Epizódok (${n})`,
  filterEpisodesPlaceholder: 'Keresés az epizódok között...',
  loadingEpisodeList: 'Epizódlista betöltése...',
  noMatchingEpisode: 'Nincs a keresésnek megfelelő epizód.',
  noAudioInFeed: 'Nem található lejátszható hanganyag ebben az RSS csatornában.',
  autoDownloadOn: 'Auto letöltés: Be',
  autoDownloadOff: 'Auto letöltés: Ki',
  stoppedAt: 'Megállítva',
  addToQueue: 'Hozzáadás a sorhoz',
  deleteOfflineDownload: 'Offline letöltés törlése',
  showMoreEpisodes: (n) => `További ${n} adás mutatása`,
  showAllEpisodes: (n) => `Összes megjelenítése (${n})`,

  remaining: 'Hátralevő',
  showNotes: 'Műsor tartalma',
  noShowNotes: 'Ehhez az epizódhoz nem érkezett részletes leírás a csatornától.',
  resumeAt: (time) => `Folytatás (${time})`,
  queueShort: 'Sorba',
  deleteShort: 'Törlés',

  playlistsTitle: 'Lejátszási listák és Mappák',
  playlistsSubtitle: (count, size) => `${count} offline letöltött adás · ${size} tárhely`,
  newFolderPlaceholder: 'Új egyéni mappa...',
  folderButton: 'Mappa',
  thematicFoldersTitle: 'Tematikus offline mappák',
  automaticLabel: 'Automatikus',
  noDownloadsTitle: 'Még nincs offline letöltött adásod',
  noDownloadsDesc:
    'Tölts le epizódokat bármely csatornánál, és az Earful automatikusan tematikus mappákba rendezi őket internet nélküli hallgatáshoz.',
  customUserFolder: 'Egyéni felhasználói mappa',
  startFolder: 'Indítás',
  deleteFolder: 'Mappa törlése',
  changeFolder: 'Mappa módosítása',
  deleteOfflineFile: 'Offline fájl törlése',
  playbackQueueTitle: (n) => `Lejátszási sor (${n})`,
  clearQueue: 'Ürítés',
  emptyQueueDesc:
    'A lejátszási sor jelenleg üres. Koppints a „Sorhoz adás” ikonra bármely epizódnál vagy indíts el egy tematikus mappát.',
  moveUp: 'Feljebb',
  moveDown: 'Lejjebb',
  removeFromQueue: 'Eltávolítás a sorból',

  cycleSpeedTitle: 'Lejátszási sebesség léptetése',
  playbackSpeedLabel: (label) => `Lejátszási sebesség: ${label}`,
  skipForward: 'Előreugrás',
  skipBackward: 'Visszaugrás',
  collapsePlayer: 'Lejátszó összecsukása',
  offlineEpisodeStatus: 'Offline tárolt adás',
  onlinePlaybackStatus: 'Online lejátszás',
  playbackPosition: 'Lejátszási pozíció',
  nextEpisode: 'Következő',
  speedLabel: 'Sebesség',
  speedSliderAria: 'Lejátszási sebesség (0,5x-től 2,5x-ig)',
  decreaseSpeed: 'Sebesség csökkentése',
  increaseSpeed: 'Sebesség növelése',
  sleepLabel: 'Elalvás',
  sleepTimerButton: 'Elalvás időzítő',
  sleepMinutesAria: 'Elalvási időzítő percekben (Kikapcsolva – 2 óra)',
  endOfEpisodeShort: 'Ep. vége',
  endOfEpisode: 'Epizód végén',
  endOfEpisodeActive: 'Ep. vége aktív',
  sleepOff: 'Ki',
  stopSleepTimer: 'Időzítő leállítása',
  enableSleepTimer: 'Elalvási időzítő bekapcsolása',
  disableSleepTimer: 'Elalvási időzítő kikapcsolása',

  thematicFolders: {
    tech: { name: 'Technológia & Tudomány', subtitle: 'Szoftver, MI, tudomány és innováció' },
    news: { name: 'Hírek & Közélet', subtitle: 'Napi hírháttér, politika, gazdaság és társadalom' },
    business: { name: 'Üzlet & Pénzügy', subtitle: 'Vállalkozás, befektetés, karrier és piacok' },
    culture: { name: 'Kultúra & Történelem', subtitle: 'Művészet, film, könyvek, zene és történelem' },
    health: { name: 'Egészség & Életmód', subtitle: 'Pszichológia, sport, táplálkozás és életvitel' },
    other: { name: 'Általános & Egyéb', subtitle: 'Vegyes témájú és besorolatlan adások' },
  },

  settingsSubtitle: 'Beállítások, testreszabás és tárhelykezelés',
  languageTitle: 'Alkalmazás nyelve',
  languageDesc: 'Automatikusan felismeri a rendszer nyelvét (nem támogatott nyelv esetén angol).',
  languageAuto: 'Automatikus',
  languageAutoActive: (langName) => `Aktív rendszernyelv: ${langName}`,
  permissionsTitle: 'Engedélyek ellenőrzése',
  permissionsSubtitle: 'Letöltésekhez, OPML fájlokhoz és zavartalan háttér-lejátszáshoz',
  permissionsRefresh: 'Engedélyek újraellenőrzése',
  storagePermTitle: 'Háttértár-hozzáférés',
  storagePermGranted: 'Engedélyezve — letöltés és OPML mentés aktív',
  storagePermDenied: 'Nincs engedélyezve',
  storagePermWeb: 'Webes böngésző — engedélyezhető a helyi mentéshez',
  batteryPermTitle: 'Akkumulátorkímélő kikapcsolása (háttérben futtatás)',
  batteryPermGranted: 'Engedélyezve — lezárt képernyővel is folyamatosan szól',
  batteryPermDenied: 'Akkumulátorkímélő korlátozása aktív',
  batteryPermWeb: 'Webes mód — Android APK-ban nyitható meg',
  allowButton: 'Engedélyezés',
  appearanceTitle: 'Megjelenés és Sötét mód',
  themeStyleLabel: 'Téma stílusa',
  themeDark: 'Sötét mód',
  themeAmoled: 'AMOLED Fekete',
  themeLight: 'Világos mód',
  accentColorLabel: 'Kiemelő szín (Accent)',
  accentNames: {
    sky: 'Cián',
    amber: 'Borostyán',
    emerald: 'Smaragd',
    indigo: 'Kobalt',
    rose: 'Korall',
  },
  fontSizeLabel: 'Betűméret',
  fontSizeNames: {
    sm: 'Kicsi',
    md: 'Normál',
    lg: 'Nagy',
    xl: 'Extra nagy',
  },
  densityLabel: 'Elrendezés sűrűsége',
  densityComfortable: 'Kényelmes',
  densityCompact: 'Kompakt',
  playbackSpeedTitle: 'Lejátszási sebesség',
  syncStorageTitle: 'Szinkronizálás, Letöltések és Tárhely',
  autoSyncLabel: 'Friss adások automatikus szinkronizálása',
  everyNHours: (h) => `${h} óránként`,
  hoursUnit: (h) => `${h} óra`,
  lastSyncLabel: (time) => `Utolsó frissítés: ${time}`,
  wifiOnlyLabel: 'Letöltés kizárólag Wi-Fi hálózaton',
  wifiOnlyDesc: 'Mobilinternet használatakor figyelmeztet és védi az adatkeretet.',
  autoDownloadNewLabel: 'Új epizódok automatikus letöltése',
  autoDownloadNewDesc: 'Frissítéskor automatikusan elmenti a legújabb részt az engedélyezett csatornáknál.',
  maxEpisodesLabel: 'Maximális tárolt epizód csatornánként',
  maxEpisodesDesc: 'Ennyi offline adást tart meg az automatikus letöltő.',
  nEpisodesOption: (n) => `${n} epizód`,
  offlineLibrarySizeLabel: 'Offline hangtár mérete',
  offlineLibrarySizeDesc: (count, size) => `${count} mentett adás · ${size}`,
  deleteAllDownloads: 'Összes letöltés törlése',
  notificationsTitle: 'Értesítési preferenciák',
  notifyNewEpisodesLabel: 'Új epizód értesítések',
  notifyNewEpisodesDesc: 'Rendszerszintű értesítés, ha új adás jelenik meg a követett csatornákon.',
  notifyDownloadCompleteLabel: 'Offline letöltés kész értesítés',
  notifyDownloadCompleteDesc: 'Visszajelzés az epizód sikeres offline mentése után.',
  notifyLockscreenLabel: 'Médiavezérlő az értesítési sávon és zárképernyőn',
  notifyLockscreenDesc: 'Lejátszásvezérlő megjelenítése a felső értesítési sávon, zárolt képernyőn és Bluetooth eszközökön.',
  opmlTitle: 'OPML Import és Export',
  opmlDesc: (count) =>
    `Hozd át feliratkozásaidat más podcast alkalmazásból (AntennaPod, Pocket Casts, Apple Podcasts), vagy készíts szabványos OPML biztonsági mentést (${count} csatorna).`,
  opmlImportButton: 'OPML fájl importálása',
  opmlExportButton: 'Feliratkozások exportálása (.opml)',
  androidBuildTitle: 'Android APK & iOS IPA Fordítás',
  androidBuildDesc: 'Capacitor Android (.apk) és iOS (.ipa) csomagolás, plusz GitHub Actions felhős IPA fordítás.',
  viewBuildScript: 'build.sh (Android)',
  viewDevDocs: 'SETUP_ANDROID_DEV.md',
  viewIosBuildScript: 'build-ios.sh (iOS)',
  viewIosDocs: 'SETUP_IOS_DEV.md (GitHub IPA)',
  buildScriptModalTitle: 'build.sh — Android APK Fordító Szkript',
  devDocsModalTitle: 'Részletes Android Fejlesztői Dokumentáció',
  iosBuildScriptModalTitle: 'build-ios.sh — iOS IPA Fordító Szkript',
  iosDocsModalTitle: 'iOS & GitHub Actions IPA Útmutató',
  downloadFile: 'Fájl letöltése',
  docAvailableRoot: 'Ez a fájl a projekt gyökérkönyvtárában érhető el a gépen.',
  docOfflineUnavailable: 'A fájl megtekintése offline módban nem érhető el.',
  githubPageTitle: 'GitHub oldal',
  githubPageDesc: 'Forráskód, dokumentáció és kiadások a GitHubon.',
  openGithubButton: 'Megnyitás GitHubon',

  installShort: 'Telepítés',
  installApp: 'Alkalmazás telepítése',
  installIos: 'Telepítés iOS-re',
  installIosTitle: 'Telepítés iPhone / iPad készülékre',
  installIosStep1: 'Koppints a Megosztás ikonra a Safari alsó sávjában.',
  installIosStep2: 'Görgess le, és válaszd a Főképernyőhöz adás opciót.',
  gotIt: 'Értem',

  storagePromptTitle: 'Háttértár-hozzáférés engedélyezése',
  storagePromptSubtitle: 'Letöltések és OPML fájlok kezelése',
  storagePromptBody:
    'Ahhoz, hogy podcast epizódokat tudj letölteni a készülékedre, valamint OPML fájlokat importálhass és exportálhass, az Earful engedélyt kér a telefon tárhelyének eléréséhez.',
  batteryPromptTitle: 'Háttérben futtatás engedélyezése',
  batteryPromptSubtitle: 'Akkumulátorkímélő kikapcsolása',
  batteryPromptBody:
    'Ahhoz, hogy az adások lezárt képernyő mellett és a háttérben is megszakítás nélkül szóljanak, engedélyezd az akkumulátorkímélő korlátozás feloldását. Ha most kihagyod, a Beállításokban bármikor engedélyezheted később.',
  laterButton: 'Később',
  exitConfirmTitle: 'Kilépés az alkalmazásból',
  exitConfirmBody: 'Biztosan ki szeretnél lépni az Earfulból?',
  stayButton: 'Maradok',
  exitButton: 'Kilépés',

  toastStorageGranted: 'Háttértár-hozzáférés engedélyezve.',
  toastStorageDeniedLater: 'A tárhely-hozzáférést később a Beállításokban is engedélyezheted.',
  toastBatterySettingsOpened: 'Akkumulátorkímélő beállítás megnyitva — engedélyezd a korlátlan futtatást.',
  toastBackgroundPrefSaved: 'Háttérben futtatási preferencia elmentve.',
  toastOfflineNotCached: 'Offline módban a még nem gyorsítótárazott csatorna nem tölthető be.',
  toastWifiOnlyError: 'Wi-Fi-only letöltés aktív. Kapcsold ki a beállításokban mobilnethez.',
  toastDownloadFailed: 'Hangfájl letöltése sikertelen.',
  toastDownloadChunkError: 'Hiba a letöltés közben.',
  toastOfflineSaved: (title) => `Offline mentve: ${title}`,
  toastDownloadCompleteNotifTitle: 'Letöltés kész — Earful',
  toastDownloadError: 'Letöltési hiba',
  toastUnsubscribed: (title) => `Leiratkozva: ${title}`,
  toastSubscribed: (title) => `Feliratkozva: ${title}`,
  toastSubscribeFailed: 'Feliratkozás sikertelen',
  toastNewEpisodesArrived: (count) => `${count} új epizód érkezett.`,
  toastAllChannelsUpToDate: 'Minden csatorna naprakész.',
  toastPlaybackError: 'A hangfájl lejátszása nem sikerült.',
  toastNotDownloadedOffline: 'Ez az epizód nincs letöltve offline hallgatáshoz.',
  toastOfflineAudioMissing: 'Az offline hangfájl nem található.',
  toastSleepEndedEpisode: 'Elalvási időzítő: epizód végén leállítva.',
  toastBackAgainToExit: 'Húzd vissza még egyszer a kilépéshez.',
  toastSleepExpired: 'Elalvási időzítő lejárt — a lejátszás leállt.',
  toastSleepEndOfEpSet: 'Elalvási időzítő: az aktuális epizód végén megáll.',
  toastSleepMinutesSet: (m) => `Elalvási időzítő beállítva: ${m} perc.`,
  toastSleepCancelled: 'Elalvási időzítő kikapcsolva.',
  toastAddedToQueue: (title) => `Sorhoz adva: ${title}`,
  toastFolderPlaybackStarted: (count) => `Mappa lejátszása elindítva (${count} adás).`,
  toastDownloadDeleted: 'Offline letöltés törölve.',
  toastAllDownloadsDeleted: 'Az összes offline letöltött adás törölve.',
  toastMovedToFolder: 'Adás áthelyezve a kiválasztott mappába.',
  toastFolderCreated: (name) => `Új mappa létrehozva: ${name}`,
  toastOpmlExportedPath: (count, path) => `${count} csatorna exportálva (${path}).`,
  toastOpmlExported: (count) => `${count} csatorna exportálva OPML fájlba.`,
  toastOpmlNoChannels: 'Nem található podcast csatorna az OPML fájlban.',
  toastOpmlImporting: (count) => `${count} csatorna importálása folyamatban...`,
  toastOpmlImported: (count) => `${count} új csatorna sikeresen importálva az OPML fájlból.`,
  toastOpmlImportError: 'OPML importálási hiba',
  toastOpmlPickError: 'Nem sikerült beolvasni a kiválasztott fájlt.',
  toastRemovedFromContinue: 'Eltávolítva a megkezdett adások közül.',
  toastClearedContinueListening: 'Minden félbehagyott adás törölve a listából.',
  toastRestartedEpisode: 'Műsor újraindítva elölről (0:00).',
};

const DICTIONARIES: Record<AppLanguage, Translations> = { en: EN, de: DE, hu: HU };

export const LANGUAGE_OPTIONS: { id: AppLanguage; label: string; nativeLabel: string }[] = [
  { id: 'en', label: 'English', nativeLabel: 'English' },
  { id: 'de', label: 'German', nativeLabel: 'Deutsch' },
  { id: 'hu', label: 'Hungarian', nativeLabel: 'Magyar' },
];

export function mapLocaleToAppLanguage(localeTag: string | undefined | null): AppLanguage {
  if (!localeTag) return 'en';
  const primary = localeTag.trim().toLowerCase().split(/[-_]/)[0];
  if (primary === 'hu' || primary === 'hun') return 'hu';
  if (primary === 'de' || primary === 'deu' || primary === 'ger') return 'de';
  return 'en';
}

export function detectNavigatorLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'en';
  const primaryLocale =
    (Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages[0]
      : navigator.language) || 'en';
  return mapLocaleToAppLanguage(primaryLocale);
}

export function resolveAppLanguage(
  pref: LanguagePreference | undefined,
  systemLang?: AppLanguage
): AppLanguage {
  if (pref === 'en' || pref === 'de' || pref === 'hu') return pref;
  return systemLang || detectNavigatorLanguage();
}

export function getTranslations(lang: AppLanguage = 'en'): Translations {
  return DICTIONARIES[lang] || EN;
}

export function getDateLocale(lang: AppLanguage = 'en'): string {
  if (lang === 'de') return 'de-DE';
  if (lang === 'hu') return 'hu-HU';
  return 'en-US';
}

interface I18nContextValue {
  lang: AppLanguage;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({ lang: 'en', t: EN });

export const I18nProvider: React.FC<{ lang: AppLanguage; children: React.ReactNode }> = ({
  lang,
  children,
}) => {
  const value = React.useMemo(() => ({ lang, t: getTranslations(lang) }), [lang]);
  return React.createElement(I18nContext.Provider, { value }, children);
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
