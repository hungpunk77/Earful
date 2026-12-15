import React, { memo, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  ListMusic,
  Pause,
  Play,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { THEMATIC_CATEGORIES } from '../lib/categorizer';
import { formatBytes, formatDuration } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type {
  CustomPlaylistFolder,
  DownloadedEpisodeMeta,
  PlaybackProgress,
  PodcastEpisode,
} from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface PlaylistsViewProps {
  downloads: DownloadedEpisodeMeta[];
  customFolders: CustomPlaylistFolder[];
  queueEpisodes: PodcastEpisode[];
  progressMap: Record<string, PlaybackProgress>;
  currentEpisodeId?: string;
  isPlaying: boolean;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onPlayFolder: (episodes: PodcastEpisode[]) => void;
  onDeleteDownload: (episodeId: string) => void;
  onMoveEpisodeToFolder: (episodeId: string, folderId: string) => void;
  onCreateCustomFolder: (name: string) => void;
  onDeleteCustomFolder: (folderId: string) => void;
  onMoveQueueItem: (index: number, direction: -1 | 1) => void;
  onRemoveQueueItem: (episodeId: string) => void;
  onClearQueue: () => void;
}

function toPodcastEpisode(d: DownloadedEpisodeMeta): PodcastEpisode {
  return {
    id: d.id,
    feedUrl: d.feedUrl,
    podcastTitle: d.podcastTitle,
    title: d.title,
    description: d.description,
    audioUrl: d.audioUrl,
    pubDate: d.pubDate,
    durationSec: d.durationSec,
    fileSizeBytes: d.sizeBytes,
    artworkUrl: d.artworkUrl,
    categories: d.categories,
  };
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = memo(({
  downloads,
  customFolders,
  queueEpisodes,
  progressMap,
  currentEpisodeId,
  isPlaying,
  onPlayEpisode,
  onInspectEpisode,
  onPlayFolder,
  onDeleteDownload,
  onMoveEpisodeToFolder,
  onCreateCustomFolder,
  onDeleteCustomFolder,
  onMoveQueueItem,
  onRemoveQueueItem,
  onClearQueue,
}) => {
  const { t } = useI18n();
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    tech: true,
    news: true,
    business: true,
    culture: true,
    health: true,
    other: true,
  });
  const [newFolderName, setNewFolderName] = useState('');

  const allFolderOptions = useMemo(
    () => [
      ...THEMATIC_CATEGORIES.map((c) => ({
        id: c.id,
        name: t.thematicFolders[c.id]?.name || c.name,
      })),
      ...customFolders.map((f) => ({ id: f.id, name: f.name })),
    ],
    [customFolders, t.thematicFolders]
  );

  const groupedDownloads = useMemo(() => {
    const map: Record<string, DownloadedEpisodeMeta[]> = {};
    for (const cat of THEMATIC_CATEGORIES) {
      map[cat.id] = [];
    }
    for (const cf of customFolders) {
      map[cf.id] = [];
    }
    for (const dl of downloads) {
      if (map[dl.folderId]) {
        map[dl.folderId].push(dl);
      } else {
        map.other.push(dl);
      }
    }
    return map;
  }, [downloads, customFolders]);

  const totalBytes = useMemo(
    () => downloads.reduce((acc, d) => acc + (d.sizeBytes || 0), 0),
    [downloads]
  );

  const toggleFolder = (id: string) => {
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onCreateCustomFolder(clean);
    setNewFolderName('');
  };

  return (
    <div className="space-y-5 sm:space-y-7 w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 truncate">
            {t.playlistsTitle}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {t.playlistsSubtitle(downloads.length, formatBytes(totalBytes))}
          </p>
        </div>

        <form onSubmit={handleAddFolder} className="flex gap-2 w-full sm:w-auto min-w-0">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t.newFolderPlaceholder}
            className="flex-1 min-w-0 min-h-[40px] sm:min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
          <button
            type="submit"
            className="min-h-[40px] sm:min-h-[42px] px-3.5 sm:px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
          >
            <FolderPlus className="w-4 h-4" />
            <span>{t.folderButton}</span>
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start min-w-0">
        {/* Left/Main: Thematic & Custom Folders */}
        <div className="lg:col-span-7 space-y-3 min-w-0 w-full">
          <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {t.thematicFoldersTitle}
            </h2>
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 shrink-0">
              {t.automaticLabel}
            </span>
          </div>

          {downloads.length === 0 && customFolders.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-2">
              <WifiOff className="w-7 h-7 mx-auto text-slate-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.noDownloadsTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {t.noDownloadsDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 min-w-0">
              {[
                ...THEMATIC_CATEGORIES.map((c) => ({
                  id: c.id,
                  name: t.thematicFolders[c.id]?.name || c.name,
                  subtitle: t.thematicFolders[c.id]?.subtitle || c.subtitle,
                  isCustom: false,
                })),
                ...customFolders.map((cf) => ({
                  id: cf.id,
                  name: cf.name,
                  subtitle: t.customUserFolder,
                  isCustom: true,
                })),
              ].map((folder) => {
                const items = groupedDownloads[folder.id] || [];
                if (!folder.isCustom && items.length === 0) return null;

                const isOpen = expandedFolders[folder.id] ?? true;
                const folderBytes = items.reduce((s, i) => s + (i.sizeBytes || 0), 0);

                return (
                  <div
                    key={folder.id}
                    className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 overflow-hidden min-w-0 w-full"
                  >
                    <div className="p-3 sm:p-4 flex items-center justify-between gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleFolder(folder.id)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                        >
                          <Folder className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {folder.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                            {t.episodesCount(items.length)} · {formatBytes(folderBytes)}
                          </p>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {items.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onPlayFolder(items.map(toPodcastEpisode))}
                            className="min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span className="hidden xs:inline sm:inline">{t.startFolder}</span>
                          </button>
                        )}
                        {folder.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomFolder(folder.id)}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            aria-label={t.deleteFolder}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isOpen && items.length > 0 && (
                      <div className="border-t border-slate-200 dark:border-slate-800/80 divide-y divide-slate-200 dark:divide-slate-800/60">
                        {items.map((dl) => {
                          const ep = toPodcastEpisode(dl);
                          const isCurrent = currentEpisodeId === dl.id;
                          const prog = progressMap[dl.id];
                          const totalDur = prog?.durationSec || dl.durationSec;

                          return (
                            <div key={dl.id} className="episode-row-opt p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => onPlayEpisode(ep)}
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                                style={
                                  isCurrent
                                    ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                                    : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                                }
                                aria-label={isCurrent && isPlaying ? t.pause : t.play}
                              >
                                {isCurrent && isPlaying ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4 translate-x-0.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => onInspectEpisode(ep)}
                                className="flex-1 min-w-0 text-left cursor-pointer group"
                              >
                                <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate group-hover:underline">
                                  {dl.title}
                                </p>
                                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                                  <span className="truncate">{dl.podcastTitle}</span>
                                  {dl.durationSec > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0">{formatDuration(dl.durationSec)}</span>
                                    </>
                                  )}
                                  {prog?.completed ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                                        <CheckCircle2 className="w-3 h-3" />
                                        {t.listened}
                                      </span>
                                    </>
                                  ) : prog && prog.positionSec > 0 ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0 font-mono-num" style={{ color: 'var(--accent-primary)' }}>
                                        {t.stoppedAt}: {formatDuration(prog.positionSec)}
                                        {totalDur > 0 ? `/${formatDuration(totalDur)}` : ''}
                                      </span>
                                    </>
                                  ) : null}
                                </div>
                              </button>

                              <select
                                value={dl.folderId}
                                onChange={(e) => onMoveEpisodeToFolder(dl.id, e.target.value)}
                                aria-label={t.changeFolder}
                                className="hidden sm:block max-w-[140px] text-xs rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-700 dark:text-slate-200 shrink-0"
                              >
                                {allFolderOptions.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => onDeleteDownload(dl.id)}
                                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                                aria-label={t.deleteOfflineFile}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Playback Queue */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 overflow-hidden min-w-0 w-full">
          <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <ListMusic className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t.playbackQueueTitle(queueEpisodes.length)}
              </h2>
            </div>

            {queueEpisodes.length > 0 && (
              <button
                type="button"
                onClick={onClearQueue}
                className="text-xs font-medium text-rose-500 hover:underline shrink-0 cursor-pointer"
              >
                {t.clearQueue}
              </button>
            )}
          </div>

          {queueEpisodes.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t.emptyQueueDesc}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/70 max-h-[540px] overflow-y-auto">
              {queueEpisodes.map((ep, idx) => {
                const isCurrent = ep.id === currentEpisodeId;
                const prog = progressMap[ep.id];
                return (
                  <div key={ep.id} className="episode-row-opt p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(ep)}
                      className="shrink-0 cursor-pointer"
                    >
                      <PodcastArtwork
                        src={ep.artworkUrl}
                        alt={ep.title}
                        size="sm"
                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onInspectEpisode(ep)}
                      className="flex-1 min-w-0 text-left cursor-pointer group"
                    >
                      <p
                        className={`text-xs sm:text-sm font-medium truncate group-hover:underline ${
                          isCurrent ? 'font-semibold' : 'text-slate-900 dark:text-slate-100'
                        }`}
                        style={isCurrent ? { color: 'var(--accent-primary)' } : undefined}
                      >
                        {ep.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {ep.podcastTitle}
                        {prog?.completed
                          ? ` · ${t.listened}`
                          : prog && prog.positionSec > 0
                            ? ` · ${formatDuration(prog.positionSec)}`
                            : ''}
                      </p>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveQueueItem(idx, -1)}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        aria-label={t.moveUp}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === queueEpisodes.length - 1}
                        onClick={() => onMoveQueueItem(idx, 1)}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        aria-label={t.moveDown}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveQueueItem(ep.id)}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label={t.removeFromQueue}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
