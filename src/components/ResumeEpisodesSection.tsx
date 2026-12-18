import React, { memo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  LayoutGrid,
  Pause,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { formatDuration } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PlaybackProgress, PodcastEpisode } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface ResumeEpisodesSectionProps {
  episodes: PodcastEpisode[];
  progressMap: Record<string, PlaybackProgress>;
  currentEpisodeId?: string;
  isPlaying: boolean;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
  onRemoveEpisode: (episodeId: string) => void;
  onClearAll: () => void;
}

export const ResumeEpisodesSection: React.FC<ResumeEpisodesSectionProps> = memo(
  ({
    episodes,
    progressMap,
    currentEpisodeId,
    isPlaying,
    onPlayEpisode,
    onInspectEpisode,
    onRemoveEpisode,
    onClearAll,
  }) => {
    const { t } = useI18n();
    const scrollerRef = useRef<HTMLDivElement | null>(null);
    const [mosaicOpen, setMosaicOpen] = useState(false);

    if (episodes.length === 0) return null;

    const scrollByCards = (dir: -1 | 1) => {
      const el = scrollerRef.current;
      if (!el) return;
      el.scrollBy({ left: dir * 300, behavior: 'smooth' });
    };

    return (
      <section className="space-y-2.5 min-w-0 max-w-full">
        <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
          <button
            type="button"
            onClick={() => setMosaicOpen((v) => !v)}
            className="flex-1 flex items-center gap-2 min-w-0 text-left group cursor-pointer py-1"
            aria-expanded={mosaicOpen}
          >
            <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:underline">
              {t.continueListeningTitle}
            </h2>
            {mosaicOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMosaicOpen((v) => !v)}
              className="inline-flex items-center gap-1 min-h-[34px] px-1.5 rounded-lg text-xs font-mono-num text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 whitespace-nowrap cursor-pointer transition-colors"
              title={mosaicOpen ? t.backToHorizontalRow : t.mosaicGridTwoCols}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>{t.episodesCount(episodes.length)}</span>
            </button>

            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer transition-colors"
              title={t.clearContinueListening}
              aria-label={t.clearContinueListening}
            >
              <Trash2 className="w-4 h-4 shrink-0" />
            </button>

            {!mosaicOpen && episodes.length > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollByCards(-1)}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                  aria-label={t.scrollLeft}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCards(1)}
                  className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
                  aria-label={t.scrollRight}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {mosaicOpen ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {episodes.map((ep) => {
              const prog = progressMap[ep.id];
              const pos = prog?.positionSec || 0;
              const total = prog?.durationSec || ep.durationSec || 0;
              const pct =
                total > 0 ? Math.min(100, Math.max(2, Math.round((pos / total) * 100))) : 5;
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
                  className="cv-card rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-2.5 sm:p-3 flex flex-col justify-between gap-2.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer text-left min-w-0"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="relative">
                      <PodcastArtwork
                        src={ep.artworkUrl}
                        alt={ep.title}
                        size="lg"
                        className="w-full aspect-square rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveEpisode(ep.id);
                        }}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer transition-colors"
                        title={t.removeFromContinue}
                        aria-label={t.removeFromContinue}
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayEpisode(ep);
                        }}
                        className="absolute bottom-2 right-2 min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform"
                        style={
                          isCurrent
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-contrast)',
                              }
                            : { backgroundColor: 'rgba(11, 13, 18, 0.88)', color: '#ffffff' }
                        }
                        aria-label={isCurrent && isPlaying ? t.pause : t.resume}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 translate-x-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {ep.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {ep.podcastTitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-0.5">
                    <div className="h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--accent-primary)' }}
                      />
                    </div>
                    <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400 truncate">
                      {formatDuration(pos)}
                      {total > 0 ? ` / ${formatDuration(total)}` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            ref={scrollerRef}
            className="flex flex-nowrap gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {episodes.map((ep) => {
              const prog = progressMap[ep.id];
              const pos = prog?.positionSec || 0;
              const total = prog?.durationSec || ep.durationSec || 0;
              const pct =
                total > 0 ? Math.min(100, Math.max(2, Math.round((pos / total) * 100))) : 5;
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
                  className="w-[276px] sm:w-[304px] shrink-0 snap-start rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800/80 p-3 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <PodcastArtwork
                      src={ep.artworkUrl}
                      alt={ep.title}
                      size="sm"
                      className="w-12 h-12 rounded-xl shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {ep.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {ep.podcastTitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveEpisode(ep.id);
                      }}
                      className="w-8 h-8 -mr-1 -mt-1 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer transition-colors"
                      title={t.removeFromContinue}
                      aria-label={t.removeFromContinue}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: 'var(--accent-primary)' }}
                        />
                      </div>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400 truncate">
                        {formatDuration(pos)}
                        {total > 0 ? ` / ${formatDuration(total)}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayEpisode(ep);
                      }}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
                      style={
                        isCurrent
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                      }
                      aria-label={isCurrent && isPlaying ? t.pause : t.resume}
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
        )}
      </section>
    );
  }
);
