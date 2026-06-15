CREATE TABLE IF NOT EXISTS "users" (
  "username" varchar(32) PRIMARY KEY NOT NULL,
  "password_hash" text
);

CREATE TABLE IF NOT EXISTS "games" (
  "name" varchar(32) PRIMARY KEY NOT NULL,
  "uid" bigint NOT NULL,
  "type" varchar(16) NOT NULL,
  "players" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "state" jsonb NOT NULL,
  "runtime" jsonb,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "games_type_idx" ON "games" ("type");

CREATE TABLE IF NOT EXISTS "subscriptions" (
  "username" varchar(32) NOT NULL,
  "game_name" varchar(32) NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  CONSTRAINT "subscriptions_username_game_name_pk" PRIMARY KEY ("username", "game_name")
);

CREATE INDEX IF NOT EXISTS "subscriptions_username_idx" ON "subscriptions" ("username");

CREATE TABLE IF NOT EXISTS "messages" (
  "id" serial PRIMARY KEY NOT NULL,
  "body" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
