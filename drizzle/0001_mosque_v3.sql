ALTER TABLE mosque_content ADD COLUMN category TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE mosque_broadcast (
  id INTEGER PRIMARY KEY NOT NULL CHECK(id=1),
  state TEXT NOT NULL DEFAULT 'idle' CHECK(state IN ('idle','scheduled','live','ended')),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  day TEXT NOT NULL DEFAULT '',
  time TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
