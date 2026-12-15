import React, { memo } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  ListPlus,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { formatBytes, formatDate, formatDuration } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PlaybackProgress, PodcastEpisode } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface EpisodeDetailModalProps {
  episode: PodcastEpisode;
  isCurrent: boolean;
  isPlaying: boolean;
  isDownloaded: boolean;
  downloadProgress?: number;
  progress?: PlaybackProgress;
  onClose: () => void;
  onOpenChannel: (feedUrl: string, podcastTitle: string, artworkUrl: string) => void;
  onPlayEpisode: (ep: PodcastEpisode) => void;
  onRestartEpisode?: (ep: PodcastEpisode) => void;
  onRemoveProgress?: (episodeId: string) => void;
  onAddToQueue: (ep: PodcastEpisode) => void;
  onDownloadEpisode: (ep: PodcastEpisode) => void;
  onDeleteDownload: (episodeId: string) => void;
}

export const EpisodeDetailModal: React.FC<EpisodeDetailModalProps> = memo(
  ({
    episode,
    isCurrent,
    isPlaying,
    isDownloaded,
    downloadProgress,
    progress,
    onClose,
    onOpenChannel,
    onPlayEpisode,
    onRestartEpisode,
    onRemoveProgress,
    onAddToQueue,
    onDownloadEpisode,
    onDeleteDownload,
  }) => {
    const { lang, t } = useI18n();
    const totalDur = progress?.durationSec || episode.durationSec || 0;
    const pos = progress?.positionSec || 0;
    const pct = totalDur > 0 ? Math.min(100, Math.round((pos / totalDur) * 100)) : 0;
    const hasStarted = Boolean(progress && pos > 0 && !progress.completed);

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14, ease: 'easeOut' }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4"
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-xl max-h-[88dvh] sm:max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#13161E] border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden will-change-transform"
        >
          {/* Mobile drag handle affordance */}
          <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          {/* Header */}
          <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-slate-200 dark:border-slate-800/80 flex items-start gap-3.5 shrink-0">
            <PodcastArtwork
              src={episode.artworkUrl}
              alt={episode.title}
              size="md"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shrink-0 shadow-sm"
            />

            <div className="flex-1 min-w-0">
              {episode.feedUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenChannel(episode.feedUrl, episode.podcastTitle, episode.artworkUrl)
                  }
                  className="inline-flex items-center gap-0.5 max-w-full text-xs font-semibold hover:underline cursor-pointer text-left"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <span className="truncate">{episode.podcastTitle}</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              ) : (
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {episode.podcastTitle}
                </p>
              )}
              <h2 className="mt-0.5 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 leading-snug">
                {episode.title}
              </h2>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                {episode.pubDate && <span>{formatDate(episode.pubDate, lang)}</span>}
                {episode.durationSec > 0 && (
                  <>
                    {episode.pubDate && <span aria-hidden="true">·</span>}
                    <span className="font-mono-num">{formatDuration(episode.durationSec)}</span>
                  </>
                )}
                {episode.fileSizeBytes > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{formatBytes(episode.fileSizeBytes)}</span>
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
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body: Progress + Show Notes */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
            {progress?.completed ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.listened}</span>
                </div>
                {onRestartEpisode && (
                  <button
                    type="button"
                    onClick={() => onRestartEpisode(episode)}
                    className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.restartEpisode}</span>
                  </button>
                )}
              </div>
            ) : hasStarted || (progress && progress.updatedAt > 0) ? (
              <div className="space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span style={{ color: 'var(--accent-primary)' }}>
                      {t.stoppedAt}: {formatDuration(pos)}
                    </span>
                    {totalDur > 0 && (
                      <span className="text-slate-500 dark:text-slate-400">
                        {t.remaining}: {formatDuration(Math.max(0, totalDur - pos))}
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(3, pct)}%`,
                        backgroundColor: 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>

                {(onRestartEpisode || onRemoveProgress) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {onRestartEpisode && (
                      <button
                        type="button"
                        onClick={() => onRestartEpisode(episode)}
                        className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.restartEpisode}</span>
                      </button>
                    )}
                    {onRemoveProgress && (
                      <button
                        type="button"
                        onClick={() => onRemoveProgress(episode.id)}
                        className="min-h-[36px] px-3 rounded-xl border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{t.removeFromContinue}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : null}

            <div className="space-y-2">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                {t.showNotes}
              </h3>
              {episode.description ? (
                <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line break-words">
                  {episode.description}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">{t.noShowNotes}</p>
              )}
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="px-4 sm:px-6 pt-3.5 pb-[max(var(--safe-bottom),14px)] border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#13161E] flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onPlayEpisode(episode)}
              className="min-h-[46px] flex-1 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition-transform shadow-sm"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              {isCurrent && isPlaying ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>{t.pause}</span>
                </>
              ) : hasStarted ? (
                <>
                  <Play className="w-4 h-4 translate-x-0.5" />
                  <span>{t.resumeAt(formatDuration(pos))}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 translate-x-0.5" />
                  <span>{t.play}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onAddToQueue(episode)}
              className="min-h-[46px] min-w-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
              title={t.addToQueue}
              aria-label={t.addToQueue}
            >
              <ListPlus className="w-4 h-4" />
              <span className="hidden sm:inline">{t.queueShort}</span>
            </button>

            {isDownloaded ? (
              <button
                type="button"
                onClick={() => onDeleteDownload(episode.id)}
                className="min-h-[46px] min-w-[46px] px-3.5 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
                title={t.deleteOfflineDownload}
                aria-label={t.deleteOfflineDownload}
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">{t.deleteShort}</span>
              </button>
            ) : downloadProgress !== undefined ? (
              <div className="min-h-[46px] min-w-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs font-mono-num text-slate-500">
                {downloadProgress > 0 ? (
                  `${downloadProgress}%`
                ) : (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onDownloadEpisode(episode)}
                className="min-h-[46px] min-w-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
                title={t.downloadForOffline}
                aria-label={t.downloadForOffline}
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{t.download}</span>
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    );
  }
);
