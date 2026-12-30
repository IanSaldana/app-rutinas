import { isWarning } from './machine';
import type { PlayerState } from './machine';

export const SIDE_SWITCH_NOTICE_MS = 4000;

export type PlayerPhase = 'work' | 'warning' | 'rest';

export function getPlayerView(state: PlayerState) {
  const segment = state.segments[state.index];
  const { remainingMs, durationMs } = state.timer;
  const warning = isWarning(state);
  const phase: PlayerPhase = segment.kind === 'rest' ? 'rest' : warning ? 'warning' : 'work';
  const works = state.segments.filter((item) => item.kind === 'work');
  const passed = state.segments.slice(0, state.index).filter((item) => item.kind === 'work').length;
  const half = durationMs / 2;

  return {
    segment,
    phase,
    seconds: Math.ceil(remainingMs / 1000),
    label:
      state.status === 'paused'
        ? 'En pausa'
        : phase === 'rest'
          ? 'Descanso'
          : phase === 'warning'
            ? 'Últimos segundos'
            : 'Trabajo',
    exerciseNumber: segment.itemIndex + 1,
    exerciseCount: Math.max(...works.map((item) => item.itemIndex)) + 1,
    round: segment.round,
    rounds: works[works.length - 1].round,
    workTotal: works.length,
    workDone: passed,
    workCurrent: segment.kind === 'work' ? passed : null,
    nextExerciseId:
      state.segments.slice(state.index + 1).find((item) => item.exerciseId !== segment.exerciseId)
        ?.exerciseId ?? null,
    sideSwitch:
      segment.kind === 'work' &&
      segment.unilateral &&
      remainingMs <= half &&
      remainingMs > half - SIDE_SWITCH_NOTICE_MS,
  };
}

export type PlayerView = ReturnType<typeof getPlayerView>;
