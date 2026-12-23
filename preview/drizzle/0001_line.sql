ALTER TABLE preview_users ADD COLUMN line_id TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX preview_users_line ON preview_users(line_id);
