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

-- ---------------------------------------------------------------------------
-- team_members: the up-to-two teammates a member adds on the Team page.
-- The member's own handle stays on users.handle (slot 1), so this table only
-- holds slots 2 and 3. Deleting an account removes its team rows with it.
-- Adding this table to a database that already has members is safe: it creates
-- the table and touches no existing row.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS team_members (
    id         uuid        PRIMARY KEY,
    user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slot       smallint    NOT NULL,
    handle     varchar(64) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT team_members_slot_range CHECK (slot IN (2, 3)),
    CONSTRAINT team_members_handle_not_empty CHECK (length(btrim(handle)) > 0),
    CONSTRAINT team_members_user_slot_key UNIQUE (user_id, slot)
);

CREATE INDEX IF NOT EXISTS team_members_user_idx ON team_members (user_id);

-- ---------------------------------------------------------------------------
-- v7: proof that a member owns the Codeforces handle they registered with.
--
-- A member puts a short random token in their Codeforces first name (or
-- organisation) for a minute; the server reads it back through the public API
-- and clears it again. Until that has happened the member is "unverified":
-- they can use every page, but the leaderboard does not rank them.
--
--   handle_verified       true once the token was seen and the handle cleared.
--   handle_token          the token waiting to be seen (NULL when idle).
--   handle_token_expires  when that token stops being accepted (30 minutes).
--
-- Rows that already exist keep handle_verified = false: they registered before
-- this check existed, so they verify once from the Profile page.
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_verified boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_token text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_token_expires timestamptz;

-- One account per Codeforces handle, whatever the capitalisation. A handle that
-- is already claimed cannot be registered again. On a database that already
-- holds two accounts with the same handle the index is skipped with a notice
-- instead of failing the migration; the API check still refuses new duplicates.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE relname = 'users_handle_lower_key' AND relkind = 'i'
  ) THEN
    BEGIN
      CREATE UNIQUE INDEX users_handle_lower_key ON users (lower(handle));
    EXCEPTION WHEN unique_violation THEN
      RAISE NOTICE 'users_handle_lower_key not created: this database already has duplicate handles';
    END;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS users_handle_token_idx ON users (handle_token) WHERE handle_token IS NOT NULL;

-- ---------------------------------------------------------------------------
-- v8: how the handle was proven, and when.
--
--   handle_verify_method  'api_key' (an API key that only the account owner can
--                         create was used to read the account's own sources) or
--                         'profile_token' (the v7 method: a code placed in the
--                         Codeforces profile for a minute).
--   handle_verified_at    when it happened.
--
-- The API key and secret themselves are NEVER stored: they exist only for the
-- one verification request and are discarded. There is no column for them on
-- purpose, and nothing in the server writes them anywhere else.
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_verify_method varchar(16);
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_verified_at timestamptz;

-- ---------------------------------------------------------------------------
-- v8: profile picture.
--
-- The image lives in the database, not on disk: it survives a restart and a
-- redeploy, needs no writable upload directory, and travels with a database
-- backup. The server accepts PNG, JPEG or WebP up to 2 MB, and stores the
-- bytes exactly as received.
--
--   avatar_mime        the content type the bytes were validated as
--   avatar_bytes       the image itself
--   avatar_updated_at  when it was last replaced (the browser uses it to know
--                      that a cached copy is stale)
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_mime varchar(32);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_bytes bytea;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz;
