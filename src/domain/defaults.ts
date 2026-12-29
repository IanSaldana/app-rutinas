import type { AlertConfig } from './types';

export const DEFAULT_ALERTS: AlertConfig = {
  countdown: true,
  start: true,
  tenSeconds: true,
  rest: true,
  finish: true,
  sideSwitch: true,
  voice: false,
  vibration: true,
  sounds: true,
};

export const DEFAULT_PROFILE = {
  id: 1 as const,
  weightKg: null,
  unit: 'kg' as const,
  weeklyGoal: 4,
  theme: 'light' as const,
  onboardingDone: false,
  alerts: DEFAULT_ALERTS,
};

export function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function estimateRoutineDurationSec(routine: {
  workSec: number;
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
}, itemCount: number): number {
  if (itemCount <= 0) return 0;
  const perRound = itemCount * routine.workSec + Math.max(0, itemCount - 1) * routine.restSec;
  return routine.rounds * perRound + Math.max(0, routine.rounds - 1) * routine.restBetweenRoundsSec;
}
