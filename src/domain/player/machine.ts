import { CUE_TOLERANCE_MS, crossedCues, entryCues, warningThresholdMs } from './alerts';
import type { Cue } from './alerts';
import type { Segment } from './timeline';
import { extendTimer, pauseTimer, pausedTimer, resumeTimer, startTimer, syncTimer } from './timer';
import type { Timer } from './timer';

export const EXTRA_REST_MS = 10000;

export type PlayerStatus = 'ready' | 'running' | 'paused' | 'finished';

export type SegmentRecord = {
  elapsedMs: number;
  completed: boolean;
  skipped: boolean;
};

export type PlayerState = {
  status: PlayerStatus;
  segments: Segment[];
  index: number;
  timer: Timer;
  records: SegmentRecord[];
  startedAt: number | null;
  endedAt: number | null;
  endedEarly: boolean;
};

export type PlayerEvent = {
  type: 'start' | 'tick' | 'pause' | 'resume' | 'next' | 'previous' | 'addRest' | 'exit';
  now: number;
};

export type PlayerStep = { state: PlayerState; cues: Cue[] };

export function createPlayer(segments: Segment[]): PlayerState {
  if (segments.length === 0) {
    throw new Error('La rutina no tiene ejercicios.');
  }
  return {
    status: 'ready',
    segments,
    index: 0,
    timer: pausedTimer(segments[0].durationMs),
    records: segments.map(() => ({ elapsedMs: 0, completed: false, skipped: false })),
    startedAt: null,
    endedAt: null,
    endedEarly: false,
  };
}

function updateRecord(state: PlayerState, patch: (record: SegmentRecord) => SegmentRecord) {
  return state.records.map((record, index) => (index === state.index ? patch(record) : record));
}

function finish(state: PlayerState, at: number, endedEarly: boolean): PlayerState {
  return {
    ...state,
    status: 'finished',
    timer: pauseTimer(state.timer),
    endedAt: at,
    endedEarly,
  };
}

function goTo(state: PlayerState, index: number, at: number, now: number): PlayerStep {
  const onTime = now - at <= CUE_TOLERANCE_MS;
  if (index >= state.segments.length) {
    return {
      state: finish(state, at, false),
      cues: onTime ? [{ type: 'finish' }] : [],
    };
  }
  const segment = state.segments[index];
  const running = state.status === 'running';
  return {
    state: {
      ...state,
      index,
      timer: running ? startTimer(segment.durationMs, at) : pausedTimer(segment.durationMs),
    },
    cues: running && onTime ? entryCues(segment, state.segments[state.index].kind) : [],
  };
}

function settle(initial: PlayerState, now: number): PlayerStep {
  let state = initial;
  const cues: Cue[] = [];
  while (state.status === 'running') {
    const segment = state.segments[state.index];
    const previousMs = state.timer.remainingMs;
    const timer = syncTimer(state.timer, now);
    const endsAt = timer.endsAt ?? now;
    cues.push(
      ...crossedCues(
        segment,
        timer.durationMs,
        previousMs,
        timer.remainingMs,
        Math.max(0, now - endsAt),
      ),
    );
    const done = timer.remainingMs === 0;
    state = {
      ...state,
      timer,
      records: updateRecord(state, (record) => ({
        ...record,
        elapsedMs: record.elapsedMs + previousMs - timer.remainingMs,
        completed: record.completed || (done && segment.kind === 'work'),
      })),
    };
    if (!done) break;
    const next = goTo(state, state.index + 1, endsAt, now);
    state = next.state;
    cues.push(...next.cues);
  }
  return { state, cues };
}

function previousWorkIndex(state: PlayerState): number {
  for (let index = state.index - 1; index >= 0; index -= 1) {
    if (state.segments[index].kind === 'work') return index;
  }
  return state.index;
}

function apply(state: PlayerState, { type, now }: PlayerEvent): PlayerStep {
  const kind = state.segments[state.index].kind;
  const unchanged = { state, cues: [] };
  switch (type) {
    case 'pause':
      return state.status === 'running'
        ? { state: { ...state, status: 'paused', timer: pauseTimer(state.timer) }, cues: [] }
        : unchanged;
    case 'resume':
      return state.status === 'paused'
        ? { state: { ...state, status: 'running', timer: resumeTimer(state.timer, now) }, cues: [] }
        : unchanged;
    case 'next': {
      if (kind === 'countdown') return unchanged;
      const marked =
        kind === 'work'
          ? { ...state, records: updateRecord(state, (record) => ({ ...record, skipped: true })) }
          : state;
      return goTo(marked, state.index + 1, now, now);
    }
    case 'previous':
      return kind === 'countdown' ? unchanged : goTo(state, previousWorkIndex(state), now, now);
    case 'addRest':
      return kind === 'rest'
        ? { state: { ...state, timer: extendTimer(state.timer, EXTRA_REST_MS) }, cues: [] }
        : unchanged;
    case 'exit':
      return { state: finish(state, now, true), cues: [] };
    default:
      return unchanged;
  }
}

export function step(state: PlayerState, event: PlayerEvent): PlayerStep {
  if (state.status === 'finished') return { state, cues: [] };
  if (state.status === 'ready') {
    if (event.type !== 'start') return { state, cues: [] };
    const first = state.segments[0];
    return {
      state: {
        ...state,
        status: 'running',
        timer: startTimer(first.durationMs, event.now),
        startedAt: event.now,
      },
      cues: entryCues(first, null),
    };
  }
  const settled = settle(state, event.now);
  if (settled.state.status === 'finished') return settled;
  const applied = apply(settled.state, event);
  return { state: applied.state, cues: [...settled.cues, ...applied.cues] };
}

export function isWarning(state: PlayerState): boolean {
  const { kind } = state.segments[state.index];
  return (
    kind === 'work' && state.timer.remainingMs <= warningThresholdMs(state.timer.durationMs)
  );
}

export function sessionTotals(state: PlayerState) {
  let workMs = 0;
  let restMs = 0;
  const completedExercises = new Set<string>();
  const skippedExercises = new Set<string>();
  state.records.forEach((record, index) => {
    const { kind, exerciseId } = state.segments[index];
    if (kind === 'rest') restMs += record.elapsedMs;
    if (kind !== 'work') return;
    workMs += record.elapsedMs;
    if (record.completed) {
      completedExercises.add(exerciseId);
      skippedExercises.delete(exerciseId);
    } else if (record.skipped && !completedExercises.has(exerciseId)) {
      skippedExercises.add(exerciseId);
    }
  });
  return {
    workMs,
    restMs,
    completedCount: completedExercises.size,
    skippedCount: skippedExercises.size,
  };
}
