import type { Exercise } from './types';
import type { PlayerState } from './player/machine';

const REST_MET = 1.5;

export function estimateCalories(
  state: PlayerState,
  weightKg: number | null,
  exercises: ReadonlyMap<string, Pick<Exercise, 'met'>>,
): number | null {
  if (weightKg === null) return null;
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new RangeError('El peso debe ser un número mayor que cero.');
  }

  const metHours = state.segments.reduce((total, segment, index) => {
    const elapsedHours = state.records[index].elapsedMs / 3_600_000;
    if (!Number.isFinite(elapsedHours) || elapsedHours < 0) {
      throw new RangeError('La duración registrada no es válida.');
    }
    if (segment.kind === 'rest') return total + REST_MET * elapsedHours;
    if (segment.kind !== 'work') return total;

    const exercise = exercises.get(segment.exerciseId);
    if (!exercise || !Number.isFinite(exercise.met) || exercise.met <= 0) {
      throw new Error(`No hay un valor MET válido para ${segment.exerciseId}.`);
    }
    return total + exercise.met * elapsedHours;
  }, 0);

  return Math.round(metHours * weightKg);
}
