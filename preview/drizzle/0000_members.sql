CREATE TABLE preview_users (
 id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, google_id TEXT UNIQUE,
 name TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE preview_state (
 key TEXT PRIMARY KEY, value TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX preview_state_expiry ON preview_state(expires);
--> statement-breakpoint
CREATE TABLE preview_records (
 owner TEXT NOT NULL REFERENCES preview_users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL, expires INTEGER NOT NULL,
 PRIMARY KEY(owner, kind, id)
);
