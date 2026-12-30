import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_ALERTS, DEFAULT_PROFILE } from '@/src/domain/defaults';
import {
  checkpointRoutineSnapshot,
  checkpointWeightKg,
} from '@/src/domain/player/checkpoint';
import type {
  AlertConfig,
  Exercise,
  Profile,
  Routine,
  RoutineDraft,
  RoutineItem,
  RoutineWithItems,
  Session,
  SessionCheckpoint,
} from '@/src/domain/types';

type ProfileRow = {
  id: number;
  weight_kg: number | null;
  unit: string;
  weekly_goal: number;
  theme: string;
  onboarding_done: number;
  alerts_json: string;
  updated_at: string;
};

type ExerciseRow = {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string;
  difficulty: string;
  met: number;
  unilateral: number;
  instructions: string;
  illustration_key: string;
  image_uri: string | null;
  is_custom: number;
  favorite: number;
  created_at: string;
  updated_at: string;
};

type RoutineRow = {
  id: string;
  name: string;
  color: string;
  image_uri: string | null;
  icon_key: string;
  category: string | null;
  work_sec: number;
  rest_sec: number;
  rounds: number;
  rest_between_rounds_sec: number;
  favorite: number;
  music_service: string | null;
  music_playlist: string | null;
  last_started_at: string | null;
  created_at: string;
  updated_at: string;
};

type RoutineItemRow = {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  work_sec_override: number | null;
  rest_sec_override: number | null;
  note: string | null;
};

type SessionRow = {
  id: string;
  routine_id: string;
  routine_name: string;
  routine_snapshot_json: string;
  started_at: string;
  ended_at: string | null;
  total_sec: number;
  work_sec: number;
  rest_sec: number;
  completed_count: number;
  skipped_count: number;
  calories: number | null;
  rating: number | null;
  note: string | null;
  incomplete: number;
  weight_kg: number | null;
};

type CheckpointRow = {
  routine_id: string;
  session_id: string;
  timeline_json: string;
  segment_index: number;
  remaining_ms: number;
  updated_at: string;
};

type DraftRow = {
  routine_id: string;
  draft_json: string;
  updated_at: string;
};

function toProfile(row: ProfileRow): Profile {
  let alerts: AlertConfig = DEFAULT_ALERTS;
  try {
    alerts = { ...DEFAULT_ALERTS, ...JSON.parse(row.alerts_json) };
  } catch {
    alerts = DEFAULT_ALERTS;
  }
  return {
    id: 1,
    weightKg: row.weight_kg,
    unit: row.unit === 'lb' ? 'lb' : 'kg',
    weeklyGoal: row.weekly_goal,
    theme: row.theme === 'dark' ? 'dark' : 'light',
    onboardingDone: row.onboarding_done === 1,
    alerts,
    updatedAt: row.updated_at,
  };
}

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group as Exercise['muscleGroup'],
    equipment: row.equipment as Exercise['equipment'],
    difficulty: row.difficulty as Exercise['difficulty'],
    met: row.met,
    unilateral: row.unilateral === 1,
    instructions: row.instructions,
    illustrationKey: row.illustration_key as Exercise['illustrationKey'],
    imageUri: row.image_uri,
    isCustom: row.is_custom === 1,
    favorite: row.favorite === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRoutine(row: RoutineRow): Routine {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    imageUri: row.image_uri,
    iconKey: row.icon_key as Routine['iconKey'],
    category: row.category as Routine['category'],
    workSec: row.work_sec,
    restSec: row.rest_sec,
    rounds: row.rounds,
    restBetweenRoundsSec: row.rest_between_rounds_sec,
    favorite: row.favorite === 1,
    musicService: row.music_service,
    musicPlaylist: row.music_playlist,
    lastStartedAt: row.last_started_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRoutineItem(row: RoutineItemRow): RoutineItem {
  return {
    id: row.id,
    routineId: row.routine_id,
    exerciseId: row.exercise_id,
    position: row.position,
    workSecOverride: row.work_sec_override,
    restSecOverride: row.rest_sec_override,
    note: row.note,
  };
}

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    routineId: row.routine_id,
    routineName: row.routine_name,
    routineSnapshotJson: row.routine_snapshot_json,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    totalSec: row.total_sec,
    workSec: row.work_sec,
    restSec: row.rest_sec,
    completedCount: row.completed_count,
    skippedCount: row.skipped_count,
    calories: row.calories,
    rating: row.rating,
    note: row.note,
    incomplete: row.incomplete === 1,
    weightKg: row.weight_kg,
  };
}

function toCheckpoint(row: CheckpointRow): SessionCheckpoint {
  const checkpoint: SessionCheckpoint = {
    routineId: row.routine_id,
    sessionId: row.session_id,
    timelineJson: row.timeline_json,
    segmentIndex: row.segment_index,
    remainingMs: row.remaining_ms,
    updatedAt: row.updated_at,
    weightKg: checkpointWeightKg({
      routineId: row.routine_id,
      sessionId: row.session_id,
      timelineJson: row.timeline_json,
      segmentIndex: row.segment_index,
      remainingMs: row.remaining_ms,
      updatedAt: row.updated_at,
    }),
  };
  checkpoint.routineSnapshotJson = checkpointRoutineSnapshot(checkpoint);
  return checkpoint;
}

function toDraft(row: DraftRow): RoutineDraft {
  return {
    routineId: row.routine_id,
    draftJson: row.draft_json,
    updatedAt: row.updated_at,
  };
}

export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const row = await db.getFirstAsync<ProfileRow>('SELECT * FROM profile WHERE id = 1');
  return row
    ? toProfile(row)
    : { ...DEFAULT_PROFILE, alerts: { ...DEFAULT_ALERTS }, updatedAt: new Date().toISOString() };
}

export async function updateProfile(
  db: SQLiteDatabase,
  patch: Partial<Pick<Profile, 'weightKg' | 'unit' | 'weeklyGoal' | 'theme' | 'onboardingDone' | 'alerts'>>,
): Promise<Profile> {
  const current = await getProfile(db);
  const next: Profile = {
    ...current,
    ...patch,
    alerts: patch.alerts ? { ...current.alerts, ...patch.alerts } : current.alerts,
    updatedAt: new Date().toISOString(),
  };
  await db.runAsync(
    `UPDATE profile
     SET weight_kg = ?, unit = ?, weekly_goal = ?, theme = ?, onboarding_done = ?, alerts_json = ?, updated_at = ?
     WHERE id = 1`,
    [
      next.weightKg,
      next.unit,
      next.weeklyGoal,
      next.theme,
      next.onboardingDone ? 1 : 0,
      JSON.stringify(next.alerts),
      next.updatedAt,
    ],
  );
  return next;
}

export async function listExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises ORDER BY is_custom ASC, name COLLATE NOCASE ASC',
  );
  return rows.map(toExercise);
}

export async function getExercise(db: SQLiteDatabase, id: string): Promise<Exercise | null> {
  const row = await db.getFirstAsync<ExerciseRow>('SELECT * FROM exercises WHERE id = ?', [id]);
  return row ? toExercise(row) : null;
}

export async function insertExercise(
  db: SQLiteDatabase,
  exercise: Omit<Exercise, 'createdAt' | 'updatedAt'>,
): Promise<Exercise> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO exercises
      (id, name, muscle_group, equipment, difficulty, met, unilateral,
       instructions, illustration_key, image_uri, is_custom, favorite, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      exercise.id,
      exercise.name,
      exercise.muscleGroup,
      exercise.equipment,
      exercise.difficulty,
      exercise.met,
      exercise.unilateral ? 1 : 0,
      exercise.instructions,
      exercise.illustrationKey,
      exercise.imageUri,
      exercise.isCustom ? 1 : 0,
      exercise.favorite ? 1 : 0,
      now,
      now,
    ],
  );
  return { ...exercise, createdAt: now, updatedAt: now };
}

export async function updateExercise(
  db: SQLiteDatabase,
  exercise: Omit<Exercise, 'createdAt' | 'updatedAt' | 'isCustom' | 'favorite'>,
): Promise<void> {
  await db.runAsync(
    `UPDATE exercises
     SET name = ?, muscle_group = ?, equipment = ?, difficulty = ?, met = ?, unilateral = ?,
         instructions = ?, illustration_key = ?, image_uri = ?, updated_at = ?
     WHERE id = ? AND is_custom = 1`,
    [
      exercise.name,
      exercise.muscleGroup,
      exercise.equipment,
      exercise.difficulty,
      exercise.met,
      exercise.unilateral ? 1 : 0,
      exercise.instructions,
      exercise.illustrationKey,
      exercise.imageUri,
      new Date().toISOString(),
      exercise.id,
    ],
  );
}

export async function listRoutineNamesUsingExercise(
  db: SQLiteDatabase,
  exerciseId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT DISTINCT routines.name AS name
     FROM routine_items JOIN routines ON routines.id = routine_items.routine_id
     WHERE routine_items.exercise_id = ?`,
    [exerciseId],
  );
  const drafts = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM routine_drafts WHERE instr(draft_json, ?) > 0',
    [`"exerciseId":${JSON.stringify(exerciseId)}`],
  );
  const names = rows.map((row) => row.name);
  return drafts?.total ? [...names, 'un borrador sin guardar'] : names;
}

export async function deleteExercise(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM exercises WHERE id = ? AND is_custom = 1', [id]);
}

export async function listRoutines(db: SQLiteDatabase): Promise<Routine[]> {
  const rows = await db.getAllAsync<RoutineRow>(
    'SELECT * FROM routines ORDER BY favorite DESC, created_at ASC',
  );
  return rows.map(toRoutine);
}

export async function listRoutineItems(
  db: SQLiteDatabase,
  routineId: string,
): Promise<RoutineItem[]> {
  const rows = await db.getAllAsync<RoutineItemRow>(
    'SELECT * FROM routine_items WHERE routine_id = ? ORDER BY position ASC',
    [routineId],
  );
  return rows.map(toRoutineItem);
}

export async function listRoutinesWithItems(db: SQLiteDatabase): Promise<RoutineWithItems[]> {
  const [routines, rows] = await Promise.all([
    listRoutines(db),
    db.getAllAsync<RoutineItemRow>('SELECT * FROM routine_items ORDER BY routine_id, position ASC'),
  ]);
  const byRoutine = new Map<string, RoutineItem[]>();
  for (const item of rows.map(toRoutineItem)) {
    const group = byRoutine.get(item.routineId);
    if (group) group.push(item);
    else byRoutine.set(item.routineId, [item]);
  }
  return routines.map((routine) => ({ ...routine, items: byRoutine.get(routine.id) ?? [] }));
}

export async function listCheckpointRoutineIds(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ routine_id: string }>('SELECT routine_id FROM session_checkpoints');
  return new Set(rows.map((row) => row.routine_id));
}

export async function getRoutineWithItems(
  db: SQLiteDatabase,
  id: string,
): Promise<RoutineWithItems | null> {
  const row = await db.getFirstAsync<RoutineRow>('SELECT * FROM routines WHERE id = ?', [id]);
  if (!row) return null;
  return { ...toRoutine(row), items: await listRoutineItems(db, id) };
}

export async function upsertRoutine(
  db: SQLiteDatabase,
  routine: Omit<Routine, 'createdAt' | 'updatedAt'> & { createdAt?: string },
  items: Omit<RoutineItem, 'id' | 'routineId'>[],
): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routines
        (id, name, color, image_uri, icon_key, category, work_sec, rest_sec,
         rounds, rest_between_rounds_sec, favorite, music_service, music_playlist,
         last_started_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name, color = excluded.color, image_uri = excluded.image_uri,
         icon_key = excluded.icon_key, category = excluded.category,
         work_sec = excluded.work_sec, rest_sec = excluded.rest_sec,
         rounds = excluded.rounds, rest_between_rounds_sec = excluded.rest_between_rounds_sec,
         favorite = excluded.favorite, music_service = excluded.music_service,
         music_playlist = excluded.music_playlist, updated_at = excluded.updated_at`,
      [
        routine.id,
        routine.name,
        routine.color,
        routine.imageUri,
        routine.iconKey,
        routine.category,
        routine.workSec,
        routine.restSec,
        routine.rounds,
        routine.restBetweenRoundsSec,
        routine.favorite ? 1 : 0,
        routine.musicService,
        routine.musicPlaylist,
        routine.lastStartedAt,
        routine.createdAt ?? now,
        now,
      ],
    );
    await db.runAsync('DELETE FROM routine_items WHERE routine_id = ?', [routine.id]);
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO routine_items
          (id, routine_id, exercise_id, position, work_sec_override, rest_sec_override, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `${routine.id}-${item.position}-${item.exerciseId}`,
          routine.id,
          item.exerciseId,
          item.position,
          item.workSecOverride,
          item.restSecOverride,
          item.note,
        ],
      );
    }
  });
}

export async function markRoutineStarted(
  db: SQLiteDatabase,
  id: string,
  startedAt: string,
): Promise<void> {
  await db.runAsync('UPDATE routines SET last_started_at = ? WHERE id = ?', [startedAt, id]);
}

export async function deleteRoutine(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM routine_drafts WHERE routine_id = ?', [id]);
  await db.runAsync('DELETE FROM routines WHERE id = ?', [id]);
}

export async function listSessions(db: SQLiteDatabase): Promise<Session[]> {
  const rows = await db.getAllAsync<SessionRow>(
    'SELECT * FROM sessions ORDER BY started_at DESC',
  );
  return rows.map(toSession);
}

export async function getSession(db: SQLiteDatabase, id: string): Promise<Session | null> {
  const row = await db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', [id]);
  return row ? toSession(row) : null;
}

export async function insertSession(db: SQLiteDatabase, session: Session): Promise<void> {
  await db.runAsync(
    `INSERT INTO sessions
      (id, routine_id, routine_name, routine_snapshot_json, started_at, ended_at,
       total_sec, work_sec, rest_sec, completed_count, skipped_count, calories,
       rating, note, incomplete, weight_kg)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.routineId,
      session.routineName,
      session.routineSnapshotJson,
      session.startedAt,
      session.endedAt,
      session.totalSec,
      session.workSec,
      session.restSec,
      session.completedCount,
      session.skippedCount,
      session.calories,
      session.rating,
      session.note,
      session.incomplete ? 1 : 0,
      session.weightKg,
    ],
  );
}

export async function updateSessionFeedback(
  db: SQLiteDatabase,
  id: string,
  rating: number | null,
  note: string | null,
): Promise<void> {
  await db.runAsync('UPDATE sessions SET rating = ?, note = ? WHERE id = ?', [
    rating,
    note,
    id,
  ]);
}

export async function updateSessionDetails(
  db: SQLiteDatabase,
  id: string,
  changes: Pick<Session, 'completedCount' | 'skippedCount' | 'incomplete' | 'rating' | 'note'>,
): Promise<void> {
  await db.runAsync(
    `UPDATE sessions
        SET completed_count = ?, skipped_count = ?, incomplete = ?, rating = ?, note = ?
      WHERE id = ?`,
    [
      changes.completedCount,
      changes.skippedCount,
      changes.incomplete ? 1 : 0,
      changes.rating,
      changes.note,
      id,
    ],
  );
}

export async function deleteSession(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM sessions WHERE id = ?', [id]);
}

export async function getCheckpoint(
  db: SQLiteDatabase,
  routineId: string,
): Promise<SessionCheckpoint | null> {
  const row = await db.getFirstAsync<CheckpointRow>(
    'SELECT * FROM session_checkpoints WHERE routine_id = ?',
    [routineId],
  );
  return row ? toCheckpoint(row) : null;
}

export async function upsertCheckpoint(
  db: SQLiteDatabase,
  checkpoint: SessionCheckpoint,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO session_checkpoints
      (routine_id, session_id, timeline_json, segment_index, remaining_ms, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(routine_id) DO UPDATE SET
       session_id = excluded.session_id, timeline_json = excluded.timeline_json,
       segment_index = excluded.segment_index, remaining_ms = excluded.remaining_ms,
       updated_at = excluded.updated_at`,
    [
      checkpoint.routineId,
      checkpoint.sessionId,
      checkpoint.timelineJson,
      checkpoint.segmentIndex,
      checkpoint.remainingMs,
      checkpoint.updatedAt,
    ],
  );
}

export async function clearCheckpoint(db: SQLiteDatabase, routineId: string): Promise<void> {
  await db.runAsync('DELETE FROM session_checkpoints WHERE routine_id = ?', [routineId]);
}

export async function getDraft(
  db: SQLiteDatabase,
  routineId: string,
): Promise<RoutineDraft | null> {
  const row = await db.getFirstAsync<DraftRow>(
    'SELECT * FROM routine_drafts WHERE routine_id = ?',
    [routineId],
  );
  return row ? toDraft(row) : null;
}

export async function saveDraft(db: SQLiteDatabase, draft: RoutineDraft): Promise<void> {
  await db.runAsync(
    `INSERT INTO routine_drafts (routine_id, draft_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(routine_id) DO UPDATE SET
       draft_json = excluded.draft_json, updated_at = excluded.updated_at`,
    [draft.routineId, draft.draftJson, draft.updatedAt],
  );
}

export async function clearDraft(db: SQLiteDatabase, routineId: string): Promise<void> {
  await db.runAsync('DELETE FROM routine_drafts WHERE routine_id = ?', [routineId]);
}
