import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Gauge,
  Info,
  Moon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  WifiOff,
  X,
} from 'lucide-react';
import { formatDuration, formatMinutesLabel } from '../lib/format';
import { useI18n } from '../lib/i18n';
import { usePlaybackClock } from '../lib/playbackStore';
import type { PodcastEpisode } from '../types/podcast';
import { PodcastArtwork } from './PodcastArtwork';

interface MiniPlayerBarProps {
  episode: PodcastEpisode;
  isPlaying: boolean;
  isOfflineSource: boolean;
  playbackSpeed: number;
  sleepRemainingSec: number | null;
  sleepEndOfEpisode: boolean;
  onTogglePlay: () => void;
  onSkipForward: () => void;
  onCycleSpeed: () => void;
  onOpenFull: () => void;
}

const MiniPlayerProgressBar: React.FC<{ fallbackDuration: number }> = memo(
  ({ fallbackDuration }) => {
    const { currentTime, duration } = usePlaybackClock();
    const total = duration > 0 ? duration : fallbackDuration;
    const ratio = total > 0 ? Math.min(1, Math.max(0, currentTime / total)) : 0;

    return (
      <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full w-full origin-left will-change-transform"
          style={{
            transform: `scaleX(${ratio})`,
            backgroundColor: 'var(--accent-primary)',
          }}
        />
      </div>
    );
  }
);

export const MiniPlayerBar: React.FC<MiniPlayerBarProps> = memo(
  ({
    episode,
    isPlaying,
    isOfflineSource,
    playbackSpeed,
    sleepRemainingSec,
    sleepEndOfEpisode,
    onTogglePlay,
    onSkipForward,
    onCycleSpeed,
    onOpenFull,
  }) => {
    const { t } = useI18n();
    const speedLabel = `${playbackSpeed.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}×`;
    const speedActive = Math.abs(playbackSpeed - 1) > 0.01;

    return (
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white/[0.97] dark:bg-[#13161E]/[0.97] border-t border-slate-200 dark:border-slate-800/90 shadow-lg will-change-transform"
      >
        <MiniPlayerProgressBar fallbackDuration={episode.durationSec} />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenFull}
            className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 text-left cursor-pointer group active:scale-[0.99] transition-transform"
          >
            <PodcastArtwork
              src={episode.artworkUrl}
              alt={episode.title}
              size="sm"
              className="w-11 h-11 rounded-lg shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:underline">
                {episode.title}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                <span className="truncate">{episode.podcastTitle}</span>
                {isOfflineSource && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 shrink-0">
                      <WifiOff className="w-3 h-3" />
                      Offline
                    </span>
                  </>
                )}
                {(sleepRemainingSec !== null || sleepEndOfEpisode) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className="inline-flex items-center gap-1 font-mono-num shrink-0"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      <Moon className="w-3 h-3" />
                      {sleepEndOfEpisode
                        ? t.endOfEpisodeShort
                        : formatDuration(sleepRemainingSec || 0)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleSpeed();
              }}
              className={`min-h-[38px] min-w-[44px] px-2 rounded-xl text-xs font-mono-num font-bold border transition-transform active:scale-95 cursor-pointer ${
                speedActive
                  ? 'border-transparent'
                  : 'border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              style={
                speedActive
                  ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                  : undefined
              }
              title={t.cycleSpeedTitle}
              aria-label={t.playbackSpeedLabel(speedLabel)}
            >
              {speedLabel}
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
              aria-label={isPlaying ? t.pause : t.play}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
            </button>

            <button
              type="button"
              onClick={onSkipForward}
              className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer active:scale-92 transition-transform"
              aria-label={t.skipForward}
            >
              <RotateCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }
);

interface DottedSheetSliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  dots?: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}

const DottedSheetSlider: React.FC<DottedSheetSliderProps> = memo(
  ({ min, max, step, value, dots = 16, onChange, ariaLabel }) => {
    const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

    return (
      <div className="relative h-12 flex items-center select-none touch-pan-y">
        <div className="relative w-full h-7 rounded-full bg-slate-200 dark:bg-[#1A222E] border border-slate-300/60 dark:border-slate-700/60 overflow-hidden pointer-events-none">
          <div
            className="absolute inset-y-0 left-0 rounded-l-full"
            style={{
              width: `calc(${pct}% + ${(50 - pct) * 0.08}px)`,
              backgroundColor: 'var(--accent-primary)',
              opacity: pct > 0 ? 0.85 : 0,
            }}
          />
          <div className="relative z-[1] h-full w-full flex items-center justify-between px-3">
            {Array.from({ length: dots }).map((_, idx) => {
              const dotPct = dots > 1 ? (idx / (dots - 1)) * 100 : 0;
              const filled = dotPct <= pct - 1.5;
              return (
                <span
                  key={idx}
                  className="w-1 h-1 rounded-full"
                  style={{
                    backgroundColor: filled
                      ? 'var(--accent-contrast)'
                      : 'rgba(148, 163, 184, 0.72)',
                  }}
                />
              );
            })}
          </div>
        </div>

        <div
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-1.5 h-10 rounded-full bg-slate-900 dark:bg-white shadow-md ring-2 ring-white/80 dark:ring-[#111722]"
          style={{ left: `calc(${pct}% + ${(50 - pct) * 0.08}px)` }}
        />

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          aria-label={ariaLabel}
        />
      </div>
    );
  }
);

interface FullPlayerScrubberProps {
  episodeId: string;
  fallbackDuration: number;
  onSeek: (timeSec: number) => void;
}

const FullPlayerScrubber: React.FC<FullPlayerScrubberProps> = memo(
  ({ episodeId, fallbackDuration, onSeek }) => {
    const { t } = useI18n();
    const { currentTime, duration } = usePlaybackClock();
    const [scrubSec, setScrubSec] = useState<number | null>(null);
    const isPointerScrubbingRef = useRef(false);
    const pendingScrubRef = useRef<number | null>(null);

    useEffect(() => {
      setScrubSec(null);
      isPointerScrubbingRef.current = false;
      pendingScrubRef.current = null;
    }, [episodeId]);

    const commitScrub = useCallback(() => {
      if (!isPointerScrubbingRef.current) return;
      isPointerScrubbingRef.current = false;
      const target = pendingScrubRef.current;
      pendingScrubRef.current = null;
      setScrubSec(null);
      if (target !== null) {
        onSeek(target);
      }
    }, [onSeek]);

    useEffect(() => {
      if (scrubSec === null) return;
      const onGlobalRelease = () => commitScrub();
      window.addEventListener('pointerup', onGlobalRelease);
      window.addEventListener('touchend', onGlobalRelease);
      window.addEventListener('pointercancel', onGlobalRelease);
      return () => {
        window.removeEventListener('pointerup', onGlobalRelease);
        window.removeEventListener('touchend', onGlobalRelease);
        window.removeEventListener('pointercancel', onGlobalRelease);
      };
    }, [scrubSec, commitScrub]);

    const safeDuration = duration > 0 ? duration : fallbackDuration || 1;
    const rawCurrent = scrubSec !== null ? scrubSec : currentTime;
    const clampedCurrent = Math.max(0, Math.min(rawCurrent, safeDuration));
    const remaining = Math.max(0, safeDuration - clampedCurrent);
    const scrubPct =
      safeDuration > 0 ? Math.min(100, Math.max(0, (clampedCurrent / safeDuration) * 100)) : 0;

    return (
      <div className="space-y-0.5">
        <input
          type="range"
          min={0}
          max={safeDuration}
          step={1}
          value={clampedCurrent}
          onPointerDown={() => {
            isPointerScrubbingRef.current = true;
            pendingScrubRef.current = clampedCurrent;
            setScrubSec(clampedCurrent);
          }}
          onTouchStart={() => {
            isPointerScrubbingRef.current = true;
            pendingScrubRef.current = clampedCurrent;
            setScrubSec(clampedCurrent);
          }}
          onChange={(e) => {
            const raw = Number(e.target.value);
            const val = raw <= 2 ? 0 : raw;
            if (isPointerScrubbingRef.current) {
              pendingScrubRef.current = val;
              setScrubSec(val);
            } else {
              onSeek(val);
            }
          }}
          onPointerUp={commitScrub}
          onTouchEnd={commitScrub}
          onPointerCancel={commitScrub}
          className="w-full earful-slider"
          style={{ '--slider-pct': `${scrubPct}%` } as React.CSSProperties}
          aria-label={t.playbackPosition}
        />
        <div className="flex items-center justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400">
          {clampedCurrent > 2 ? (
            <button
              type="button"
              onClick={() => onSeek(0)}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
              title={t.restartEpisode}
              aria-label={t.restartEpisode}
            >
              <RotateCcw className="w-3 h-3 opacity-75" />
              <span>{formatDuration(clampedCurrent)}</span>
            </button>
          ) : (
            <span>{formatDuration(clampedCurrent)}</span>
          )}
          <span>-{formatDuration(remaining)}</span>
        </div>
      </div>
    );
  }
);

interface FullPlayerModalProps {
  episode: PodcastEpisode;
  isPlaying: boolean;
  isOfflineSource: boolean;
  playbackSpeed: number;
  skipForwardSec: number;
  skipBackwardSec: number;
  sleepRemainingSec: number | null;
  sleepEndOfEpisode: boolean;
  hasNextInQueue: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onSkipBackward: () => void;
  onSkipForward: () => void;
  onNextTrack: () => void;
  onChangeSpeed: (speed: number) => void;
  onSetSleepTimer: (minutes: number | null, endOfEpisode?: boolean, silent?: boolean) => void;
  onInspectEpisode: (ep: PodcastEpisode) => void;
}

export const FullPlayerModal: React.FC<FullPlayerModalProps> = memo(
  ({
    episode,
    isPlaying,
    isOfflineSource,
    playbackSpeed,
    skipForwardSec,
    skipBackwardSec,
    sleepRemainingSec,
    sleepEndOfEpisode,
    hasNextInQueue,
    onClose,
    onTogglePlay,
    onSeek,
    onSkipBackward,
    onSkipForward,
    onNextTrack,
    onChangeSpeed,
    onSetSleepTimer,
    onInspectEpisode,
  }) => {
    const { lang, t } = useI18n();
    const [activeSheet, setActiveSheet] = useState<'sleep' | 'speed' | null>(null);
    const [sliderMinutes, setSliderMinutes] = useState<number>(() => {
      if (sleepRemainingSec !== null && sleepRemainingSec > 0) {
        return Math.min(120, Math.max(5, Math.round(sleepRemainingSec / 60 / 5) * 5 || 5));
      }
      return 0;
    });

    useEffect(() => {
      if (sleepRemainingSec !== null && sleepRemainingSec > 0) {
        const snapped = Math.min(120, Math.max(5, Math.round(sleepRemainingSec / 60 / 5) * 5 || 5));
        setSliderMinutes(snapped);
      } else if (!sleepEndOfEpisode) {
        setSliderMinutes(0);
      }
    }, [sleepRemainingSec, sleepEndOfEpisode]);

    useEffect(() => {
      if (!activeSheet) return;
      window.dispatchEvent(new CustomEvent('earful:push-back-guard'));
      const onBackCapture = (e: Event) => {
        e.stopImmediatePropagation();
        setActiveSheet(null);
      };
      window.addEventListener('earful:android-back', onBackCapture, true);
      return () => window.removeEventListener('earful:android-back', onBackCapture, true);
    }, [activeSheet]);

    const sleepActive = sleepRemainingSec !== null || sleepEndOfEpisode;
    const speedActive = Math.abs(playbackSpeed - 1) > 0.01;
    const speedDisplay = `${playbackSpeed.toFixed(2)}×`;
    const compactSpeedLabel = `${playbackSpeed.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}×`;

    const handleSleepSliderChange = useCallback(
      (minutes: number) => {
        setSliderMinutes(minutes);
        if (minutes <= 0) {
          onSetSleepTimer(null, false, true);
        } else {
          onSetSleepTimer(minutes, false, true);
        }
      },
      [onSetSleepTimer]
    );

    return (
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-0 z-50 h-[100dvh] bg-slate-50 dark:bg-[#0B0D12] flex flex-col overflow-y-auto overscroll-contain no-scrollbar will-change-transform"
      >
        {/* Top Bar */}
        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 pt-[max(var(--safe-top),10px)] pb-1 flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer active:scale-92 transition-transform"
            aria-label={t.collapsePlayer}
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <div className="text-center min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {isOfflineSource ? t.offlineEpisodeStatus : t.onlinePlaybackStatus}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer active:scale-92 transition-transform"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content balanced within 1 viewport */}
        <div className="max-w-xl w-full mx-auto flex-1 px-4 sm:px-6 pt-1 pb-[max(var(--safe-bottom),16px)] flex flex-col justify-between gap-2 min-h-0">
          {/* Cover & Title */}
          <div className="flex flex-col items-center justify-center text-center space-y-3 my-auto py-1 min-h-0">
            <PodcastArtwork
              src={episode.artworkUrl}
              alt={episode.title}
              size="xl"
              className="w-[min(27dvh,208px)] h-[min(27dvh,208px)] sm:w-[min(32dvh,240px)] sm:h-[min(32dvh,240px)] rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 shrink-0"
            />

            <button
              type="button"
              onClick={() => onInspectEpisode(episode)}
              className="space-y-1 max-w-md group cursor-pointer text-center px-2"
            >
              <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug line-clamp-2 group-hover:underline">
                {episode.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1.5">
                <span className="truncate max-w-[240px] sm:max-w-sm">{episode.podcastTitle}</span>
                <Info className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </p>
            </button>
          </div>

          {/* Bottom Playback Zone */}
          <div className="space-y-3 shrink-0">
            <FullPlayerScrubber
              episodeId={episode.id}
              fallbackDuration={episode.durationSec}
              onSeek={onSeek}
            />

            {/* Transport Controls */}
            <div className="flex items-center justify-center gap-5 sm:gap-7">
              <button
                type="button"
                onClick={onSkipBackward}
                className="min-h-[46px] min-w-[46px] flex flex-col items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-92 transition-transform cursor-pointer"
                aria-label={`${t.skipBackward} ${skipBackwardSec}s`}
              >
                <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="text-[0.7rem] font-mono-num mt-0.5">-{skipBackwardSec}s</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                className="w-15 h-15 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shadow-lg cursor-pointer active:scale-92 transition-transform"
                style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                aria-label={isPlaying ? t.pause : t.play}
              >
                {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 translate-x-0.5" />}
              </button>

              <button
                type="button"
                onClick={onSkipForward}
                className="min-h-[46px] min-w-[46px] flex flex-col items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-92 transition-transform cursor-pointer"
                aria-label={`${t.skipForward} ${skipForwardSec}s`}
              >
                <RotateCw className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="text-[0.7rem] font-mono-num mt-0.5">+{skipForwardSec}s</span>
              </button>

              {hasNextInQueue && (
                <button
                  type="button"
                  onClick={onNextTrack}
                  className="min-h-[46px] min-w-[46px] flex flex-col items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-92 transition-transform cursor-pointer"
                  aria-label={t.nextEpisode}
                >
                  <SkipForward className="w-5 h-5" />
                  <span className="text-[0.7rem] mt-0.5">{t.nextEpisode}</span>
                </button>
              )}
            </div>

            {/* Clean 2-Button Trigger Bar: Sleep Timer & Speed */}
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveSheet((prev) => (prev === 'sleep' ? null : 'sleep'))}
                className={`min-h-[44px] px-4 rounded-2xl border inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold active:scale-95 transition-transform cursor-pointer ${
                  sleepActive
                    ? 'border-transparent shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                style={
                  sleepActive
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                    : undefined
                }
                aria-expanded={activeSheet === 'sleep'}
                aria-label={t.sleepTimerButton}
              >
                <Moon className="w-4 h-4 shrink-0" />
                <span className={sleepActive ? 'font-mono-num' : ''}>
                  {sleepEndOfEpisode
                    ? t.endOfEpisodeShort
                    : sleepRemainingSec !== null
                      ? formatDuration(sleepRemainingSec)
                      : t.sleepTimerButton}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSheet((prev) => (prev === 'speed' ? null : 'speed'))}
                className={`min-h-[44px] px-4 rounded-2xl border inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold active:scale-95 transition-transform cursor-pointer ${
                  speedActive
                    ? 'border-transparent shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#13161E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                style={
                  speedActive
                    ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }
                    : undefined
                }
                aria-expanded={activeSheet === 'speed'}
                aria-label={t.playbackSpeedLabel(compactSpeedLabel)}
              >
                <Gauge className="w-4 h-4 shrink-0" />
                <span className={speedActive ? 'font-mono-num' : ''}>
                  {speedActive ? compactSpeedLabel : t.speedLabel}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Popup Bottom Sheet Overlay for Sleep Timer or Playback Speed */}
        <AnimatePresence>
          {activeSheet && (
            <motion.div
              key="player-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setActiveSheet(null)}
              className="fixed inset-0 z-[60] bg-black/50 flex items-end justify-center"
            >
              <motion.div
                key={`player-sheet-${activeSheet}`}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl rounded-t-3xl bg-white dark:bg-[#111722] border-t border-x border-slate-200 dark:border-slate-800 px-6 pt-3 pb-[max(var(--safe-bottom),24px)] shadow-2xl space-y-5 will-change-transform"
              >
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    className="w-12 h-3 flex items-center justify-center cursor-pointer"
                    aria-label={t.close}
                  >
                    <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                  </button>
                </div>

                {activeSheet === 'speed' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-center gap-2.5">
                      <Gauge
                        className="w-5 h-5"
                        style={{ color: 'var(--accent-primary)' }}
                        aria-hidden="true"
                      />
                      <span className="text-xl font-bold font-mono-num text-slate-900 dark:text-slate-50">
                        {speedDisplay}
                      </span>
                    </div>

                    <DottedSheetSlider
                      min={0.5}
                      max={2.5}
                      step={0.05}
                      value={Math.min(2.5, Math.max(0.5, playbackSpeed))}
                      dots={17}
                      onChange={onChangeSpeed}
                      ariaLabel={t.speedSliderAria}
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-center gap-2.5">
                      <Moon
                        className="w-5 h-5"
                        style={{ color: sleepActive ? 'var(--accent-primary)' : undefined }}
                        aria-hidden="true"
                      />
                      <span className="text-xl font-bold text-slate-900 dark:text-slate-50">
                        {sleepEndOfEpisode ? (
                          t.endOfEpisode
                        ) : sleepRemainingSec !== null ? (
                          <span className="font-mono-num">
                            {formatMinutesLabel(sliderMinutes, lang)} ·{' '}
                            {formatDuration(sleepRemainingSec)}
                          </span>
                        ) : sliderMinutes > 0 ? (
                          formatMinutesLabel(sliderMinutes, lang)
                        ) : (
                          t.sleepOff
                        )}
                      </span>
                    </div>

                    <DottedSheetSlider
                      min={0}
                      max={120}
                      step={5}
                      value={sleepEndOfEpisode ? 0 : sliderMinutes}
                      dots={17}
                      onChange={handleSleepSliderChange}
                      ariaLabel={t.sleepMinutesAria}
                    />

                    <div className="flex items-center justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => onSetSleepTimer(null, !sleepEndOfEpisode, false)}
                        className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold border active:scale-96 transition-transform cursor-pointer ${
                          sleepEndOfEpisode
                            ? 'border-transparent shadow-sm'
                            : 'border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-[#192130] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                        }`}
                        style={
                          sleepEndOfEpisode
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent-primary)',
                              }
                            : undefined
                        }
                      >
                        {t.endOfEpisode}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }
);
