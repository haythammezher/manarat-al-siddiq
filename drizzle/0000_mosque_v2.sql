CREATE TABLE IF NOT EXISTS mosque_roles (
  user_id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('owner','admin','imam')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_staff_invites (
  email TEXT PRIMARY KEY NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','imam')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_prayer_days (
  day TEXT PRIMARY KEY NOT NULL,
  adhan TEXT NOT NULL,
  iqama TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_content (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('posts','events','sermons','library','kids','youth','women','charity','ramadan','volunteer')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  day TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('review','published','archived')),
  capacity INTEGER NOT NULL DEFAULT 0 CHECK(capacity BETWEEN 0 AND 10000),
  revision INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  reviewed_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mosque_content_status ON mosque_content(status,kind,day);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_questions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  answered_by TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  answered_at TEXT
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mosque_questions_user ON mosque_questions(user_id,created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_registrations (
  event_id TEXT NOT NULL REFERENCES mosque_content(id),
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(event_id,user_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mosque_audit (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mosque_audit_created ON mosque_audit(created_at);
