import type { SessionCheckpoint } from '../types';
import type { PlayerState, SegmentRecord } from './machine';
import type { Segment } from './timeline';
import { pausedTimer } from './timer';

type CheckpointPayload = {
  version: 1;
  segments: Segment[];
  records: SegmentRecord[];
  durationMs: number;
  startedAt: number;
};

export function createCheckpoint(
  state: PlayerState,
  ids: { routineId: string; sessionId: string },
  now: number,
): SessionCheckpoint | null {
  if (state.startedAt === null || state.status === 'finished') return null;
  const payload: CheckpointPayload = {
    version: 1,
    segments: state.segments,
    records: state.records,
    durationMs: state.timer.durationMs,
    startedAt: state.startedAt,
  };
  return {
    routineId: ids.routineId,
    sessionId: ids.sessionId,
    timelineJson: JSON.stringify(payload),
    segmentIndex: state.index,
    remainingMs: Math.round(state.timer.remainingMs),
    updatedAt: new Date(now).toISOString(),
  };
}

function isDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isSegment(value: unknown): value is Segment {
  const segment = value as Partial<Segment> | null;
  return (
    !!segment &&
    (segment.kind === 'countdown' || segment.kind === 'work' || segment.kind === 'rest') &&
    isDuration(segment.durationMs) &&
    segment.durationMs > 0 &&
    isDuration(segment.round) &&
    isDuration(segment.itemIndex) &&
    typeof segment.exerciseId === 'string' &&
    typeof segment.unilateral === 'boolean' &&
    typeof segment.betweenRounds === 'boolean'
  );
}

function isRecord(value: unknown): value is SegmentRecord {
  const record = value as Partial<SegmentRecord> | null;
  return (
    !!record &&
    isDuration(record.elapsedMs) &&
    typeof record.completed === 'boolean' &&
    typeof record.skipped === 'boolean'
  );
}

export function restorePlayer(checkpoint: SessionCheckpoint): PlayerState | null {
  let payload: Partial<CheckpointPayload> | null;
  try {
    payload = JSON.parse(checkpoint.timelineJson);
  } catch {
    return null;
  }
  if (!payload || payload.version !== 1) return null;
  const { segments, records, durationMs, startedAt } = payload;
  const { segmentIndex, remainingMs } = checkpoint;
  if (
    !Array.isArray(segments) ||
    !segments.every(isSegment) ||
    !Array.isArray(records) ||
    !records.every(isRecord) ||
    records.length !== segments.length ||
    !Number.isInteger(segmentIndex) ||
    segmentIndex < 0 ||
    segmentIndex >= segments.length ||
    !isDuration(durationMs) ||
    !isDuration(remainingMs) ||
    remainingMs > durationMs ||
    !isDuration(startedAt)
  ) {
    return null;
  }
  return {
    status: 'paused',
    segments,
    index: segmentIndex,
    timer: pausedTimer(durationMs, remainingMs),
    records,
    startedAt,
    endedAt: null,
    endedEarly: false,
  };
}
