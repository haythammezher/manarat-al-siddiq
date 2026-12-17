CREATE TABLE mosque_media (
 id TEXT PRIMARY KEY NOT NULL,
 title TEXT NOT NULL,
 body TEXT NOT NULL DEFAULT '',
 speaker TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('khutbah','lesson','lecture','quran','activity','other')),
 day TEXT NOT NULL,
 filename TEXT NOT NULL,
 mime TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('video','audio','document')),
 size INTEGER NOT NULL CHECK(size>0 AND size<=262144000),
 object_key TEXT NOT NULL UNIQUE,
 upload_id TEXT,
 status TEXT NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','review','published','deleting','deleted')),
 created_by TEXT NOT NULL,
 reviewed_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX mosque_media_status_date ON mosque_media(status,day,created_at);
--> statement-breakpoint
CREATE TABLE mosque_media_parts (
 media_id TEXT NOT NULL REFERENCES mosque_media(id),
 part_number INTEGER NOT NULL CHECK(part_number>0),
 etag TEXT NOT NULL,
 size INTEGER NOT NULL CHECK(size>0),
 PRIMARY KEY(media_id,part_number)
);
