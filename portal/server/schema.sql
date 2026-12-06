-- ============================================================================
-- ICPC Damanhour - Training Companion
-- Schema for PostgreSQL 12 or newer (local install, Docker, Neon, Supabase,
-- Railway, ... all work).
--
-- Normal use:  run `npm run db:init` from the project root. That script creates
--              the database named in .env (if it does not exist) and then runs
--              this file against it.
-- Manual use:  create an empty database, then run this file against it with
--              psql -d your_db -f server/schema.sql
--              Every statement is guarded, so running it twice is harmless.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- users: one row per member account.
-- The unique index is on lower(email), so the same email cannot be registered
-- twice whatever capitalisation is used. The three preference columns replace
-- the old `prefs` object in users.json.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id                    uuid         PRIMARY KEY,
    full_name             varchar(120) NOT NULL,
    email                 varchar(255) NOT NULL,
    handle                varchar(64)  NOT NULL,
    salt                  varchar(32)  NOT NULL,
    pass_hash             varchar(128) NOT NULL,
    created_at            timestamptz  NOT NULL DEFAULT now(),
    contest_reminders     boolean      NOT NULL DEFAULT true,
    include_in_leaderboard boolean     NOT NULL DEFAULT true,
    email_editorials      boolean      NOT NULL DEFAULT false,
    CONSTRAINT users_email_format CHECK (email LIKE '%_@_%._%'),
    CONSTRAINT users_handle_not_empty CHECK (length(btrim(handle)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (lower(email));
CREATE INDEX IF NOT EXISTS users_handle_idx ON users (handle);

-- ---------------------------------------------------------------------------
-- settings: small key/value table. The session token signing secret is created
-- on first start and read from here, so tokens stay valid across restarts and
-- no secret file is needed on disk.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
    key        text        PRIMARY KEY,
    value      text        NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
