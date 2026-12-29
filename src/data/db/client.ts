import type { SQLiteDatabase } from 'expo-sqlite';

import { MIGRATION_001_SQL } from './migrations/001_initial';
import { DEFAULT_ALERTS, DEFAULT_PROFILE } from '@/src/domain/defaults';
import { SEED_EXERCISES } from '@/src/data/seed/exercises';
import { SEED_ROUTINES } from '@/src/data/seed/routines';

export const DATABASE_NAME = 'rutinas.db';
export const DATABASE_VERSION = 1;

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion < 1) {
    await db.execAsync(MIGRATION_001_SQL);
  }

  await db.withTransactionAsync(async () => {
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT OR IGNORE INTO profile
        (id, weight_kg, unit, weekly_goal, theme, onboarding_done, alerts_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        DEFAULT_PROFILE.id,
        DEFAULT_PROFILE.weightKg,
        DEFAULT_PROFILE.unit,
        DEFAULT_PROFILE.weeklyGoal,
        DEFAULT_PROFILE.theme,
        DEFAULT_PROFILE.onboardingDone ? 1 : 0,
        JSON.stringify(DEFAULT_ALERTS),
        now,
      ],
    );

    const exerciseCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM exercises',
    );
    if ((exerciseCount?.count ?? 0) === 0) {
      for (const exercise of SEED_EXERCISES) {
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
      }
    }

    const routineCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM routines',
    );
    if ((routineCount?.count ?? 0) === 0) {
      for (const routine of SEED_ROUTINES) {
        await db.runAsync(
          `INSERT INTO routines
            (id, name, color, image_uri, icon_key, category, work_sec, rest_sec,
             rounds, rest_between_rounds_sec, favorite, music_service, music_playlist,
             last_started_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            routine.id,
            routine.name,
            routine.color,
            null,
            routine.iconKey,
            routine.category,
            routine.workSec,
            routine.restSec,
            routine.rounds,
            routine.restBetweenRoundsSec,
            routine.favorite ? 1 : 0,
            null,
            null,
            null,
            now,
            now,
          ],
        );

        for (const item of routine.items) {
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
      }
    }
  });

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

export async function restoreExampleRoutines(db: SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const existing = await db.getAllAsync<{ id: string }>('SELECT id FROM routines');
    const ids = new Set(existing.map((row) => row.id));
    for (const routine of SEED_ROUTINES) {
      if (ids.has(routine.id)) continue;
      await db.runAsync(
        `INSERT INTO routines
          (id, name, color, image_uri, icon_key, category, work_sec, rest_sec,
           rounds, rest_between_rounds_sec, favorite, music_service, music_playlist,
           last_started_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          routine.id,
          routine.name,
          routine.color,
          null,
          routine.iconKey,
          routine.category,
          routine.workSec,
          routine.restSec,
          routine.rounds,
          routine.restBetweenRoundsSec,
          routine.favorite ? 1 : 0,
          null,
          null,
          null,
          now,
          now,
        ],
      );
      for (const item of routine.items) {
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
    }
  });
}
