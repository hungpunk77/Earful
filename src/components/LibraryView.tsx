import React, { memo, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  List,
  Pause,
  Play,
  Podcast,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { formatDate, formatDuration } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PlaybackProgress, PodcastChannel, PodcastEpisode } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface LibraryViewProps {
  subscriptions: PodcastChannel[];
  recentEpisodes: PodcastEpisode[];
  downloadedIds: Set<string>;
  currentEpisodeId?: string;
  isPlaying: boolean;
  isRefreshingAll: boolean;
  progressMap: Record<string, PlaybackProgress>;
  compactDensity: boolean;
  onSelectChannel: (channel: PodcastChannel) => void;
  onRefreshAll: () => void;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onDownloadEpisode: (ep: PodcastEpisode) => void;
  onNavigateDiscover: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = memo(({
  subscriptions,
  recentEpisodes,
  downloadedIds,
  currentEpisodeId,
  isPlaying,
  isRefreshingAll,
  progressMap,
  compactDensity,
  onSelectChannel,
  onRefreshAll,
  onPlayEpisode,
  onInspectEpisode,
  onDownloadEpisode,
  onNavigateDiscover,
}) => {
  const { lang, t } = useI18n();
  const freshScrollerRef = useRef<HTMLDivElement | null>(null);
  const [freshListOpen, setFreshListOpen] = useState(false);

  const sortedFreshEpisodes = useMemo(
    () => recentEpisodes.slice(0, 40),
    [recentEpisodes]
  );

  const scrollFresh = (dir: -1 | 1) => {
    const el = freshScrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 300, behavior: 'smooth' });
  };

  return (
    <div className="space-y-5 sm:space-y-7 min-w-0 max-w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 truncate">
            {t.subscriptionsTitle}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {t.subscriptionsSubtitle(subscriptions.length, downloadedIds.size)}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshAll}
          disabled={isRefreshingAll || subscriptions.length === 0}
          className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshingAll ? 'animate-spin' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      {subscriptions.length === 0 ? (
        <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 p-7 sm:p-10 text-center space-y-3.5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl mx-auto flex items-center justify-center bg-slate-100 dark:bg-slate-800">
            <Podcast className="w-6 h-6 sm:w-7 sm:h-7" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.noSubscriptionsTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t.noSubscriptionsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateDiscover}
            className="min-h-[42px] px-5 rounded-xl text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
          >
            {t.browseChannels}
          </button>
        </div>
      ) : (
        <>
          {/* Fresh Episodes at Top: Horizontal Swipe Strip (or Vertical List on Heading Tap) */}
          {sortedFreshEpisodes.length > 0 && (
            <section className="space-y-2.5 min-w-0 max-w-full">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <button
                  type="button"
                  onClick={() => setFreshListOpen((v) => !v)}
                  className="flex items-center gap-2 min-w-0 text-left group cursor-pointer py-1"
                  aria-expanded={freshListOpen}
                >
                  <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:underline">
                    {t.freshEpisodesTitle}
                  </h2>
                  {freshListOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFreshListOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-mono-num text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    title={freshListOpen ? t.horizontalRow : t.listView}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>{t.newCountLabel(sortedFreshEpisodes.length)}</span>
                  </button>

                  {!freshListOpen && sortedFreshEpisodes.length > 1 && (
                    <div className="hidden sm:flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollFresh(-1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                        aria-label={t.scrollLeft}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollFresh(1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                        aria-label={t.scrollRight}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {freshListOpen ? (
                  <div
                    className="divide-y divide-slate-200 dark:divide-slate-800/80 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 overflow-hidden min-w-0"
                  >
                    {sortedFreshEpisodes.map((ep) => {
                      const isCurrent = currentEpisodeId === ep.id;
                      const isDownloaded = downloadedIds.has(ep.id);
                      const prog = progressMap[ep.id];
                      const totalDur = prog?.durationSec || ep.durationSec;
                      const pct =
                        prog && totalDur > 0
                          ? Math.min(100, Math.round((prog.positionSec / totalDur) * 100))
                          : 0;

                      return (
                        <div
                          key={ep.id}
                          className={`episode-row-opt ${compactDensity ? 'p-2.5 sm:p-3.5' : 'p-3 sm:p-4'} flex items-center gap-2.5 sm:gap-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors min-w-0`}
                        >
                          <button
                            type="button"
                            onClick={() => onInspectEpisode(ep)}
                            className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <PodcastArtwork
                              src={ep.artworkUrl}
                              alt={ep.title}
                              size="sm"
                              className="w-12 h-12 rounded-xl shrink-0"
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                                <span className="truncate font-medium">{ep.podcastTitle}</span>
                                {ep.pubDate && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="shrink-0">{formatDate(ep.pubDate, lang)}</span>
                                  </>
                                )}
                                {ep.durationSec > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono-num shrink-0">
                                      {formatDuration(ep.durationSec)}
                                    </span>
                                  </>
                                )}
                              </div>

                              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 mt-0.5 leading-snug">
                                {ep.title}
                              </h3>

                              {prog?.completed ? (
                                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{t.listened}</span>
                                </div>
                              ) : prog && prog.positionSec > 0 ? (
                                <div className="mt-1.5 flex items-center gap-2">
                                  <div className="flex-1 max-w-[140px] h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.max(4, pct)}%`,
                                        backgroundColor: 'var(--accent-primary)',
                                      }}
                                    />
                                  </div>
                                  <span
                                    className="text-[11px] font-mono-num shrink-0"
                                    style={{ color: 'var(--accent-primary)' }}
                                  >
                                    {formatDuration(prog.positionSec)}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            {!isDownloaded && (
                              <button
                                type="button"
                                onClick={() => onDownloadEpisode(ep)}
                                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title={t.downloadForOffline}
                                aria-label={t.download}
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onPlayEpisode(ep)}
                              className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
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
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    ref={freshScrollerRef}
                    className="flex flex-nowrap gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
                    style={{ WebkitOverflowScrolling: 'touch' }}
                  >
                    {sortedFreshEpisodes.map((ep) => {
                      const isCurrent = currentEpisodeId === ep.id;
                      return (
                        <div
                          key={ep.id}
                          onClick={() => onInspectEpisode(ep)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onInspectEpisode(ep);
                            }
                          }}
                          className="w-[152px] sm:w-[172px] shrink-0 snap-start rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-2.5 flex flex-col justify-between gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer text-left"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="relative">
                              <PodcastArtwork
                                src={ep.artworkUrl}
                                alt={ep.title}
                                size="md"
                                className="w-full aspect-square rounded-xl"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPlayEpisode(ep);
                                }}
                                className="absolute bottom-2 right-2 min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform"
                                style={
                                  isCurrent
                                    ? {
                                        backgroundColor: 'var(--accent-primary)',
                                        color: 'var(--accent-contrast)',
                                      }
                                    : { backgroundColor: 'rgba(11, 13, 18, 0.88)', color: '#ffffff' }
                                }
                                aria-label={isCurrent && isPlaying ? t.pause : t.play}
                              >
                                {isCurrent && isPlaying ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4 translate-x-0.5" />
                                )}
                              </button>
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                                {ep.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {ep.podcastTitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 truncate pt-0.5">
                            <span className="truncate">
                              {ep.pubDate ? formatDate(ep.pubDate, lang) : ''}
                            </span>
                            {ep.durationSec > 0 && (
                              <span className="font-mono-num shrink-0 ml-1">
                                {formatDuration(ep.durationSec)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
            </section>
          )}

          {/* Followed Channels: 2-Column Grid */}
          <section className="space-y-3 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 px-0.5">
              {t.followedChannels}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 min-w-0">
              {subscriptions.map((ch) => (
                <button
                  key={ch.feedUrl}
                  type="button"
                  onClick={() => onSelectChannel(ch)}
                  className="cv-card text-left group rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-3 sm:p-3.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer min-w-0"
                >
                  <PodcastArtwork
                    src={ch.artworkUrl}
                    alt={ch.title}
                    size="lg"
                    className="w-full aspect-square rounded-xl sm:rounded-2xl mb-2.5 shadow-sm"
                  />
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug group-hover:underline">
                    {ch.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {ch.author}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
});
