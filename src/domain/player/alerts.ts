import type { Segment, SegmentKind } from './timeline';

export const CUE_TOLERANCE_MS = 1000;

export type Cue =
  | { type: 'countdown'; second: number }
  | { type: 'start' }
  | { type: 'switch' }
  | { type: 'rest' }
  | { type: 'warning' }
  | { type: 'sideSwitch' }
  | { type: 'finish' };

type TimedCue = { atRemainingMs: number; cue: Cue };

export function warningThresholdMs(durationMs: number): number {
  return durationMs <= 15000 ? 3000 : 10000;
}

function timedCues(segment: Segment, durationMs: number): TimedCue[] {
  if (segment.kind === 'work') {
    const cues: TimedCue[] = [
      { atRemainingMs: warningThresholdMs(durationMs), cue: { type: 'warning' } },
    ];
    if (segment.unilateral) {
      cues.push({ atRemainingMs: durationMs / 2, cue: { type: 'sideSwitch' } });
    }
    return cues.sort((a, b) => b.atRemainingMs - a.atRemainingMs);
  }
  return [3, 2, 1].map((second) => ({
    atRemainingMs: second * 1000,
    cue: { type: 'countdown', second },
  }));
}

export function crossedCues(
  segment: Segment,
  durationMs: number,
  previousMs: number,
  remainingMs: number,
  lateMs: number,
): Cue[] {
  return timedCues(segment, durationMs)
    .filter(
      ({ atRemainingMs }) =>
        previousMs > atRemainingMs &&
        remainingMs <= atRemainingMs &&
        lateMs + atRemainingMs - remainingMs <= CUE_TOLERANCE_MS,
    )
    .map(({ cue }) => cue);
}

export function entryCues(segment: Segment, previousKind: SegmentKind | null): Cue[] {
  const cues: Cue[] = [];
  if (segment.kind === 'work') {
    cues.push({ type: previousKind === 'work' ? 'switch' : 'start' });
  } else if (segment.kind === 'rest') {
    cues.push({ type: 'rest' });
  }
  return cues.concat(
    timedCues(segment, segment.durationMs)
      .filter(({ atRemainingMs }) => atRemainingMs === segment.durationMs)
      .map(({ cue }) => cue),
  );
}
