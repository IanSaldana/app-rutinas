import { normalizeText } from './biblioteca';
import { colors } from '@/src/theme/tokens';
import type { AppColor } from '@/src/theme/tokens';
import type {
  Exercise,
  IllustrationKey,
  MuscleGroup,
  Profile,
  Routine,
  RoutineWithItems,
  Session,
} from './types';

export const WORK_LIMITS = { min: 5, max: 3600, step: 5 } as const;
export const REST_LIMITS = { min: 0, max: 600, step: 5 } as const;
export const ROUNDS_LIMITS = { min: 1, max: 10, step: 1 } as const;
export const ROUND_REST_LIMITS = { min: 0, max: 600, step: 5 } as const;

export type EditorItem = {
  key: string;
  exerciseId: string;
  workSecOverride: number | null;
  restSecOverride: number | null;
};

export type EditorRoutine = {
  id: string;
  name: string;
  color: string;
  imageUri: string | null;
  iconKey: IllustrationKey;
  category: MuscleGroup | null;
  workSec: number;
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
  favorite: boolean;
  items: EditorItem[];
};

export type RoutineSort = 'recent' | 'favorites' | 'duration';

export type RoutineSummary = {
  routine: Routine;
  itemCount: number;
  durationSec: number;
  lastUsedAt: string | null;
  averageRating: number | null;
  lastNote: string | null;
  sortTimestamp: string;
};

export type WeekBar = {
  label: string;
  minutes: number;
  active: boolean;
};

export type WeeklySummary = {
  sessionsCount: number;
  weeklyGoal: number;
  minutes: number;
  streakWeeks: number;
  bars: WeekBar[];
};

export type RoutineExportV1 = {
  version: 1;
  exercises: Array<{
    id: string;
    name: string;
    muscleGroup: string;
    equipment: string;
    difficulty: string;
    met: number;
    unilateral: boolean;
    image: string | null;
    instructions: string;
  }>;
  routines: Array<{
    name: string;
    color: string;
    category: MuscleGroup | null;
    workSec: number;
    restSec: number;
    rounds: number;
    restBetweenRoundsSec: number;
    musicService: string | null;
    musicPlaylist: string | null;
    items: Array<{
      exerciseId: string;
      workSecOverride: number | null;
      restSecOverride: number | null;
      note: string | null;
    }>;
  }>;
};

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
const WEEKDAY_NAMES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
] as const;

export function stepValue(current: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, current + delta));
}

export function getItemWorkSec(item: EditorItem, workSec: number): number {
  return item.workSecOverride ?? workSec;
}

export function getItemRestSec(item: EditorItem, restSec: number): number {
  return item.restSecOverride ?? restSec;
}

export function createDefaultEditorRoutine(id: string): EditorRoutine {
  return {
    id,
    name: '',
    color: colors.amberMid,
    imageUri: null,
    iconKey: 'sentadilla',
    category: null,
    workSec: 60,
    restSec: 20,
    rounds: 2,
    restBetweenRoundsSec: 60,
    favorite: false,
    items: [],
  };
}

export function cloneRoutineToEditor(routine: RoutineWithItems): EditorRoutine {
  return {
    id: routine.id,
    name: routine.name,
    color: routine.color,
    imageUri: routine.imageUri,
    iconKey: routine.iconKey,
    category: routine.category,
    workSec: routine.workSec,
    restSec: routine.restSec,
    rounds: routine.rounds,
    restBetweenRoundsSec: routine.restBetweenRoundsSec,
    favorite: routine.favorite,
    items: routine.items.map((item) => ({
      key: `${routine.id}-${item.position}-${item.exerciseId}`,
      exerciseId: item.exerciseId,
      workSecOverride: item.workSecOverride,
      restSecOverride: item.restSecOverride,
    })),
  };
}

export function duplicateEditorRoutine(routine: EditorRoutine, newId: string): EditorRoutine {
  return {
    ...routine,
    id: newId,
    name: `${routine.name} (copia)`,
    favorite: false,
    items: routine.items.map((item, index) => ({ ...item, key: `${newId}-${index}-${item.exerciseId}` })),
  };
}

export function validateEditorRoutine(routine: EditorRoutine): string[] {
  const errors: string[] = [];
  if (!routine.name.trim()) {
    errors.push('Escribe un nombre para la rutina.');
  }
  if (routine.items.length === 0) {
    errors.push('Agrega al menos 1 ejercicio.');
  }
  if (routine.workSec < WORK_LIMITS.min || routine.workSec > WORK_LIMITS.max) {
    errors.push(`El trabajo debe estar entre ${WORK_LIMITS.min} y ${WORK_LIMITS.max} s.`);
  }
  if (routine.restSec < REST_LIMITS.min || routine.restSec > REST_LIMITS.max) {
    errors.push(`El descanso debe estar entre ${REST_LIMITS.min} y ${REST_LIMITS.max} s.`);
  }
  if (routine.rounds < ROUNDS_LIMITS.min || routine.rounds > ROUNDS_LIMITS.max) {
    errors.push(`Las vueltas deben estar entre ${ROUNDS_LIMITS.min} y ${ROUNDS_LIMITS.max}.`);
  }
  if (
    routine.restBetweenRoundsSec < ROUND_REST_LIMITS.min ||
    routine.restBetweenRoundsSec > ROUND_REST_LIMITS.max
  ) {
    errors.push(`El descanso entre vueltas debe estar entre ${ROUND_REST_LIMITS.min} y ${ROUND_REST_LIMITS.max} s.`);
  }
  for (const item of routine.items) {
    if (
      item.workSecOverride !== null &&
      (item.workSecOverride < WORK_LIMITS.min || item.workSecOverride > WORK_LIMITS.max)
    ) {
      errors.push('El trabajo de un ejercicio debe estar entre 5 y 3600 s.');
    }
    if (
      item.restSecOverride !== null &&
      (item.restSecOverride < REST_LIMITS.min || item.restSecOverride > REST_LIMITS.max)
    ) {
      errors.push('El descanso de un ejercicio debe estar entre 0 y 600 s.');
    }
  }
  return errors;
}

export function computeRoutineDurationSec(routine: {
  workSec: number;
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
  items: EditorItem[];
}): number {
  if (routine.items.length === 0) return 0;
  const workPerRound = routine.items.reduce(
    (sum, item) => sum + getItemWorkSec(item, routine.workSec),
    0,
  );
  const restPerRound = routine.items.slice(0, -1).reduce(
    (sum, item) => sum + getItemRestSec(item, routine.restSec),
    0,
  );
  return (
    routine.rounds * (workPerRound + restPerRound) +
    Math.max(0, routine.rounds - 1) * routine.restBetweenRoundsSec
  );
}

export function formatRelativeDay(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86400000);
  if (diffDays === 0) return 'hoy';
  if (diffDays === 1) return 'ayer';
  if (diffDays > 1 && diffDays < 7) return WEEKDAY_NAMES[date.getDay()];
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function buildRoutineSummaries(
  routines: RoutineWithItems[],
  sessions: Session[],
): RoutineSummary[] {
  return routines.map((routine) => {
    const ownSessions = sessions
      .filter((session) => session.routineId === routine.id)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const ratings = ownSessions
      .map((session) => session.rating)
      .filter((rating): rating is number => rating !== null);
    const lastSessionAt = ownSessions[0]?.startedAt ?? null;
    const lastUsedAt =
      lastSessionAt && routine.lastStartedAt
        ? [lastSessionAt, routine.lastStartedAt].sort((a, b) => b.localeCompare(a))[0]
        : (lastSessionAt ?? routine.lastStartedAt);
    return {
      routine,
      itemCount: routine.items.length,
      durationSec: computeRoutineDurationSec(cloneRoutineToEditor(routine)),
      lastUsedAt,
      averageRating:
        ratings.length > 0
          ? Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10
          : null,
      lastNote: ownSessions.find((session) => session.note)?.note ?? null,
      sortTimestamp: lastUsedAt ?? routine.createdAt,
    };
  });
}

export function sortRoutineSummaries(summaries: RoutineSummary[], sort: RoutineSort): RoutineSummary[] {
  const copy = [...summaries];
  if (sort === 'favorites') {
    return copy.sort(
      (a, b) =>
        Number(b.routine.favorite) - Number(a.routine.favorite) ||
        a.routine.name.localeCompare(b.routine.name, 'es'),
    );
  }
  if (sort === 'duration') {
    return copy.sort(
      (a, b) =>
        b.durationSec - a.durationSec || a.routine.name.localeCompare(b.routine.name, 'es'),
    );
  }
  return copy.sort(
    (a, b) => b.sortTimestamp.localeCompare(a.sortTimestamp) || a.routine.name.localeCompare(b.routine.name, 'es'),
  );
}

export function filterRoutineSummaries(summaries: RoutineSummary[], query: string): RoutineSummary[] {
  const clean = normalizeText(query);
  if (!clean) return summaries;
  return summaries.filter((summary) =>
    normalizeText(summary.routine.name).includes(clean),
  );
}

function startOfWeek(date: Date): Date {
  const mondayOffset = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset);
}

export function buildWeeklySummary(
  sessions: Session[],
  profile: Pick<Profile, 'weeklyGoal'>,
  now: Date = new Date(),
): WeeklySummary {
  const monday = startOfWeek(now);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  const thisWeek = sessions.filter((session) => {
    const date = new Date(session.startedAt);
    return date >= monday && date < nextMonday;
  });
  const minutes = Math.round(thisWeek.reduce((sum, session) => sum + session.totalSec, 0) / 60);
  const bars: WeekBar[] = WEEKDAY_LABELS.map((label, index) => {
    const dayStart = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    const dayEnd = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate() + 1);
    const dayMinutes = Math.round(
      thisWeek
        .filter((session) => {
          const date = new Date(session.startedAt);
          return date >= dayStart && date < dayEnd;
        })
        .reduce((sum, session) => sum + session.totalSec, 0) / 60,
    );
    return { label, minutes: dayMinutes, active: dayMinutes > 0 };
  });

  let streakWeeks = 0;
  let cursor = thisWeek.length > 0 ? monday : new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7);
  while (
    sessions.some((session) => {
      const date = new Date(session.startedAt);
      const end = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7);
      return date >= cursor && date < end;
    })
  ) {
    streakWeeks += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
  }

  return {
    sessionsCount: thisWeek.length,
    weeklyGoal: profile.weeklyGoal,
    minutes,
    streakWeeks,
    bars,
  };
}

export const ROUTINE_SWATCHES: readonly AppColor[] = [
  'amberMid',
  'skySoft',
  'border',
  'sky',
  'amber',
];

export function thumbnailColorKey(color: string): AppColor {
  return ROUTINE_SWATCHES.find((key) => colors[key] === color) ?? 'amberMid';
}

export function toItemInputs(
  items: ReadonlyArray<{
    exerciseId: string;
    workSecOverride: number | null;
    restSecOverride: number | null;
    note?: string | null;
  }>,
) {
  return items.map((item, position) => ({
    exerciseId: item.exerciseId,
    position,
    workSecOverride: item.workSecOverride,
    restSecOverride: item.restSecOverride,
    note: item.note ?? null,
  }));
}

export function formatMinutes(totalSec: number): string {
  if (totalSec <= 0) return '0 min';
  return `${Math.max(1, Math.round(totalSec / 60))} min`;
}

export function splitHomeRoutines(
  summaries: RoutineSummary[],
  sort: RoutineSort,
  query: string,
): { featured: RoutineSummary | null; list: RoutineSummary[] } {
  const recent = sortRoutineSummaries(summaries, 'recent');
  const featured = recent.find((summary) => summary.routine.favorite) ?? recent[0] ?? null;
  const sorted = filterRoutineSummaries(sortRoutineSummaries(summaries, sort), query);
  const list = query.trim()
    ? sorted
    : sorted.filter((summary) => summary.routine.id !== featured?.routine.id);
  return { featured, list };
}

export function findLastNote(
  sessions: Session[],
  routineId: string,
): { note: string; at: string } | null {
  const latest = sessions
    .filter((session) => session.routineId === routineId && session.note?.trim())
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  return latest?.note ? { note: latest.note.trim(), at: latest.startedAt } : null;
}

export function formatNoteTitle(iso: string, now: Date = new Date()): string {
  const day = formatRelativeDay(iso, now);
  if (day === 'hoy' || day === 'ayer') return `Tu nota de ${day}`;
  return day ? `Tu nota del ${day}` : 'Tu última nota';
}

export function dragTargetIndex(
  from: number,
  translationY: number,
  rowHeight: number,
  count: number,
): number {
  return Math.min(count - 1, Math.max(0, from + Math.round(translationY / rowHeight)));
}

export const NEW_ROUTINE_DRAFT_KEY = 'nueva';

export function parseDraft(json: string): EditorRoutine | null {
  try {
    const value = JSON.parse(json) as Partial<EditorRoutine> | null;
    if (!value || typeof value.id !== 'string' || typeof value.name !== 'string') return null;
    if (!Array.isArray(value.items)) return null;
    return { ...createDefaultEditorRoutine(value.id), ...value };
  } catch {
    return null;
  }
}

export function routineExportFileName(name: string): string {
  const clean = normalizeText(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${clean || 'rutina'}.json`;
}

export function buildRoutineExport(
  routine: RoutineWithItems,
  exercises: Exercise[],
): RoutineExportV1 {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return {
    version: 1,
    exercises: routine.items
      .map((item) => byId.get(item.exerciseId))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        equipment: exercise.equipment,
        difficulty: exercise.difficulty,
        met: exercise.met,
        unilateral: exercise.unilateral,
        image: exercise.imageUri,
        instructions: exercise.instructions,
      })),
    routines: [
      {
        name: routine.name,
        color: routine.color,
        category: routine.category,
        workSec: routine.workSec,
        restSec: routine.restSec,
        rounds: routine.rounds,
        restBetweenRoundsSec: routine.restBetweenRoundsSec,
        musicService: routine.musicService,
        musicPlaylist: routine.musicPlaylist,
        items: routine.items.map((item) => ({
          exerciseId: item.exerciseId,
          workSecOverride: item.workSecOverride,
          restSecOverride: item.restSecOverride,
          note: item.note,
        })),
      },
    ],
  };
}
