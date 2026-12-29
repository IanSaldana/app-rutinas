export const MIGRATION_001_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  weight_kg REAL,
  unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'lb')),
  weekly_goal INTEGER NOT NULL DEFAULT 4,
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  onboarding_done INTEGER NOT NULL DEFAULT 0,
  alerts_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  muscle_group TEXT NOT NULL,
  equipment TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  met REAL NOT NULL,
  unilateral INTEGER NOT NULL DEFAULT 0,
  instructions TEXT NOT NULL DEFAULT '',
  illustration_key TEXT NOT NULL,
  image_uri TEXT,
  is_custom INTEGER NOT NULL DEFAULT 0,
  favorite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  image_uri TEXT,
  icon_key TEXT NOT NULL,
  category TEXT,
  work_sec INTEGER NOT NULL DEFAULT 60,
  rest_sec INTEGER NOT NULL DEFAULT 20,
  rounds INTEGER NOT NULL DEFAULT 2,
  rest_between_rounds_sec INTEGER NOT NULL DEFAULT 60,
  favorite INTEGER NOT NULL DEFAULT 0,
  music_service TEXT,
  music_playlist TEXT,
  last_started_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routine_items (
  id TEXT PRIMARY KEY,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  position INTEGER NOT NULL,
  work_sec_override INTEGER,
  rest_sec_override INTEGER,
  note TEXT,
  UNIQUE(routine_id, position)
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  routine_id TEXT NOT NULL,
  routine_name TEXT NOT NULL,
  routine_snapshot_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  total_sec INTEGER NOT NULL DEFAULT 0,
  work_sec INTEGER NOT NULL DEFAULT 0,
  rest_sec INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0,
  calories REAL,
  rating INTEGER,
  note TEXT,
  incomplete INTEGER NOT NULL DEFAULT 0,
  weight_kg REAL
);

CREATE TABLE IF NOT EXISTS session_checkpoints (
  routine_id TEXT PRIMARY KEY REFERENCES routines(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  timeline_json TEXT NOT NULL,
  segment_index INTEGER NOT NULL,
  remaining_ms INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routine_drafts (
  routine_id TEXT PRIMARY KEY,
  draft_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_routine_items_routine ON routine_items(routine_id, position);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC);
`;
