import { useSyncExternalStore } from 'react';

interface PlaybackClockState {
  currentTime: number;
  duration: number;
}

let clockState: PlaybackClockState = { currentTime: 0, duration: 0 };
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export function setPlaybackClock(currentTime: number, duration?: number) {
  const nextTime = Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0;
  const nextDur =
    duration !== undefined
      ? Number.isFinite(duration) && duration >= 0
        ? duration
        : 0
      : clockState.duration;

  if (nextTime === clockState.currentTime && nextDur === clockState.duration) {
    return;
  }

  clockState = { currentTime: nextTime, duration: nextDur };
  notify();
}

export function setPlaybackClockTime(currentTime: number) {
  const nextTime = Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0;
  if (nextTime === clockState.currentTime) return;
  clockState = { ...clockState, currentTime: nextTime };
  notify();
}

export function setPlaybackClockDuration(duration: number) {
  const nextDur = Number.isFinite(duration) && duration >= 0 ? duration : 0;
  if (nextDur === clockState.duration) return;
  clockState = { ...clockState, duration: nextDur };
  notify();
}

export function getPlaybackClockSnapshot(): PlaybackClockState {
  return clockState;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePlaybackClock(): PlaybackClockState {
  return useSyncExternalStore(subscribe, getPlaybackClockSnapshot, getPlaybackClockSnapshot);
}
