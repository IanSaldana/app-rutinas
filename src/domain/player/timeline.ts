import type { Exercise, RoutineItem, RoutineWithItems } from '../types';

export const COUNTDOWN_MS = 3000;

export type SegmentKind = 'countdown' | 'work' | 'rest';

export type Segment = {
  kind: SegmentKind;
  durationMs: number;
  round: number;
  itemIndex: number;
  exerciseId: string;
  unilateral: boolean;
  betweenRounds: boolean;
};

export type TimelineRoutine = Pick<
  RoutineWithItems,
  'workSec' | 'restSec' | 'rounds' | 'restBetweenRoundsSec'
> & {
  items: ReadonlyArray<Pick<RoutineItem, 'exerciseId' | 'workSecOverride' | 'restSecOverride'>>;
};

export function buildTimeline(
  routine: TimelineRoutine,
  exercises: ReadonlyArray<Pick<Exercise, 'id' | 'unilateral'>>,
): Segment[] {
  const { items, rounds } = routine;
  if (items.length === 0) return [];
  const unilateralIds = new Set(
    exercises.filter((exercise) => exercise.unilateral).map((exercise) => exercise.id),
  );
  const segments: Segment[] = [
    {
      kind: 'countdown',
      durationMs: COUNTDOWN_MS,
      round: 1,
      itemIndex: 0,
      exerciseId: items[0].exerciseId,
      unilateral: false,
      betweenRounds: false,
    },
  ];

  for (let round = 1; round <= rounds; round += 1) {
    items.forEach((item, itemIndex) => {
      segments.push({
        kind: 'work',
        durationMs: (item.workSecOverride ?? routine.workSec) * 1000,
        round,
        itemIndex,
        exerciseId: item.exerciseId,
        unilateral: unilateralIds.has(item.exerciseId),
        betweenRounds: false,
      });

      const betweenRounds = itemIndex === items.length - 1;
      if (betweenRounds && round === rounds) return;
      const restSec = betweenRounds
        ? routine.restBetweenRoundsSec
        : (item.restSecOverride ?? routine.restSec);
      if (restSec <= 0) return;
      const nextIndex = betweenRounds ? 0 : itemIndex + 1;
      segments.push({
        kind: 'rest',
        durationMs: restSec * 1000,
        round: betweenRounds ? round + 1 : round,
        itemIndex: nextIndex,
        exerciseId: items[nextIndex].exerciseId,
        unilateral: false,
        betweenRounds,
      });
    });
  }

  return segments;
}
