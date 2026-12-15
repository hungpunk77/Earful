import React, { memo, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  ListPlus,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { formatBytes, formatDate, formatDuration } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PlaybackProgress, PodcastChannel, PodcastEpisode } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface ChannelDetailViewProps {
  channel: PodcastChannel;
  episodes: PodcastEpisode[];
  isSubscribed: boolean;
  isLoadingFeed: boolean;
  currentEpisodeId?: string;
  isPlaying: boolean;
  downloadedIds: Set<string>;
  downloadingIds: Record<string, number>;
  progressMap: Record<string, PlaybackProgress>;
  compactDensity: boolean;
  onBack: () => void;
  onToggleSubscribe: (channel: PodcastChannel, episodes: PodcastEpisode[]) => void;
  onRefreshFeed: (feedUrl: string) => void;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onAddToQueue: (ep: PodcastEpisode) => void;
  onDownloadEpisode: (ep: PodcastEpisode) => void;
  onDeleteDownload: (episodeId: string) => void;
  onToggleAutoDownload: (feedUrl: string) => void;
}

const PAGE_STEP = 50;

export const ChannelDetailView: React.FC<ChannelDetailViewProps> = memo(({
  channel,
  episodes,
  isSubscribed,
  isLoadingFeed,
  currentEpisodeId,
  isPlaying,
  downloadedIds,
  downloadingIds,
  progressMap,
  compactDensity,
  onBack,
  onToggleSubscribe,
  onRefreshFeed,
  onPlayEpisode,
  onInspectEpisode,
  onAddToQueue,
  onDownloadEpisode,
  onDeleteDownload,
  onToggleAutoDownload,
}) => {
  const { lang, t } = useI18n();
  const [episodeFilter, setEpisodeFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  useEffect(() => {
    setEpisodeFilter('');
    setVisibleCount(PAGE_STEP);
  }, [channel.feedUrl]);

  const filteredEpisodes = useMemo(() => {
    const q = episodeFilter.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q)
    );
  }, [episodes, episodeFilter]);

  const visibleEpisodes = useMemo(
    () => filteredEpisodes.slice(0, visibleCount),
    [filteredEpisodes, visibleCount]
  );

  const hasMore = visibleCount < filteredEpisodes.length;

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full overflow-x-hidden">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.back}</span>
        </button>

        <button
          type="button"
          onClick={() => onRefreshFeed(channel.feedUrl)}
          disabled={isLoadingFeed}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isLoadingFeed ? 'animate-spin' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      {/* Channel Header */}
      <div className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-3.5 sm:p-6 min-w-0">
        <div className="flex flex-row sm:flex-row gap-3.5 sm:gap-5 items-start min-w-0">
          <PodcastArtwork
            src={channel.artworkUrl}
            alt={channel.title}
            size="xl"
            className="w-20 h-20 sm:w-36 sm:h-36 rounded-xl sm:rounded-2xl shrink-0 shadow-md"
          />

          <div className="flex-1 min-w-0 space-y-2 sm:space-y-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-3xl font-bold text-slate-900 dark:text-slate-50 leading-tight line-clamp-2">
                {channel.title}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="truncate">{channel.author}</span>
                {channel.categories.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{channel.categories.slice(0, 2).join(', ')}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{t.nEpisodesOption(episodes.length)}</span>
              </div>
            </div>

            {channel.description && (
              <p className="hidden sm:line-clamp-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {channel.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onToggleSubscribe(channel, episodes)}
                className={`min-h-[38px] sm:min-h-[44px] px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  isSubscribed
                    ? 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    : 'shadow-sm'
                }`}
                style={
                  !isSubscribed
                    ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                    : undefined
                }
              >
                {isSubscribed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t.subscribed}</span>
                  </>
                ) : (
                  <span>{t.subscribe}</span>
                )}
              </button>

              {isSubscribed && (
                <button
                  type="button"
                  onClick={() => onToggleAutoDownload(channel.feedUrl)}
                  className={`min-h-[38px] sm:min-h-[44px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    channel.autoDownload
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {channel.autoDownload ? t.autoDownloadOn : t.autoDownloadOff}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Episodes List */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-0.5">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.episodesHeading(filteredEpisodes.length)}
          </h2>

          {episodes.length > 15 && (
            <div className="relative w-full sm:w-64 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={episodeFilter}
                onChange={(e) => {
                  setEpisodeFilter(e.target.value);
                  setVisibleCount(PAGE_STEP);
                }}
                placeholder={t.filterEpisodesPlaceholder}
                className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
              />
            </div>
          )}
        </div>

        {isLoadingFeed && episodes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-8 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-primary)' }} />
            <span className="text-sm">{t.loadingEpisodeList}</span>
          </div>
        ) : filteredEpisodes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            {episodeFilter.trim() ? t.noMatchingEpisode : t.noAudioInFeed}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 overflow-hidden min-w-0">
              {visibleEpisodes.map((ep) => {
                const isCurrent = currentEpisodeId === ep.id;
                const isDownloaded = downloadedIds.has(ep.id);
                const dlProgress = downloadingIds[ep.id];
                const progress = progressMap[ep.id];
                const totalDur = progress?.durationSec || ep.durationSec;
                const pct =
                  progress && totalDur > 0
                    ? Math.min(100, Math.round((progress.positionSec / totalDur) * 100))
                    : 0;
                const hasStarted = Boolean(progress && (progress.positionSec > 0 || progress.completed));

                return (
                  <div
                    key={ep.id}
                    className={`episode-row-opt ${compactDensity ? 'p-2.5 sm:p-3.5' : 'p-3 sm:p-4'} transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.02] min-w-0 ${
                      progress?.completed ? 'opacity-80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5 sm:gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onPlayEpisode(ep)}
                        className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                        style={
                          isCurrent
                            ? { backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }
                            : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                        }
                        aria-label={isCurrent && isPlaying ? t.pause : t.play}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
                        ) : (
                          <Play className="w-4 h-4 sm:w-5 sm:h-5 translate-x-0.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectEpisode(ep)}
                        className="flex-1 min-w-0 text-left cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                          {ep.pubDate && <span>{formatDate(ep.pubDate, lang)}</span>}
                          {ep.durationSec > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{formatDuration(ep.durationSec)}</span>
                            </>
                          )}
                          {ep.fileSizeBytes > 0 && (
                            <>
                              <span className="hidden sm:inline" aria-hidden="true">·</span>
                              <span className="hidden sm:inline tabular-nums">{formatBytes(ep.fileSizeBytes)}</span>
                            </>
                          )}
                          {isDownloaded && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                Offline
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="mt-0.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:underline">
                          {ep.title}
                        </h3>

                        {!compactDensity && ep.description && (
                          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {ep.description}
                          </p>
                        )}

                        {progress?.completed ? (
                          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.listened}</span>
                          </div>
                        ) : hasStarted ? (
                          <div className="mt-2 flex items-center gap-2.5">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${Math.max(4, pct)}%`,
                                  backgroundColor: 'var(--accent-primary)',
                                }}
                              />
                            </div>
                            <span
                              className="text-[11px] sm:text-xs font-mono-num shrink-0"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              {t.stoppedAt}: {formatDuration(progress!.positionSec)}
                              {totalDur > 0 ? ` / ${formatDuration(totalDur)}` : ''}
                            </span>
                          </div>
                        ) : null}
                      </button>

                      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAddToQueue(ep)}
                          className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title={t.addToQueue}
                          aria-label={t.addToQueue}
                        >
                          <ListPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>

                        {isDownloaded ? (
                          <button
                            type="button"
                            onClick={() => onDeleteDownload(ep.id)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-emerald-600 dark:text-emerald-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title={t.deleteOfflineDownload}
                            aria-label={t.deleteOfflineDownload}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : dlProgress !== undefined ? (
                          <div className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center text-xs font-mono-num text-slate-500">
                            {dlProgress > 0 ? `${dlProgress}%` : <Loader2 className="w-4 h-4 animate-spin" />}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadEpisode(ep)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title={t.downloadForOffline}
                            aria-label={t.downloadForOffline}
                          >
                            <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                  className="min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.showMoreEpisodes(Math.min(PAGE_STEP, filteredEpisodes.length - visibleCount))}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredEpisodes.length)}
                  className="min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  {t.showAllEpisodes(filteredEpisodes.length)}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
});
