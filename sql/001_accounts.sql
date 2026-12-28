-- Pagrindinę „Supabase“ bazę administruoja Kardanas. Dėl migracijų kreipkitės į jį.
-- VPS atnaujinimas SQL failų nevykdo. Pagrindinėje bazėje juos paleidžia Kardanas.
BEGIN;

CREATE SCHEMA kurjeris;
REVOKE ALL ON SCHEMA kurjeris FROM PUBLIC, anon, authenticated;

CREATE TABLE kurjeris.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname text NOT NULL CHECK (char_length(nickname) BETWEEN 1 AND 18),
  nickname_key text COLLATE "C" NOT NULL UNIQUE,
  password_hash text NOT NULL,
  email text,
  email_verified boolean NOT NULL DEFAULT false CHECK (NOT email_verified OR email IS NOT NULL),
  is_admin boolean NOT NULL DEFAULT false,
  is_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE kurjeris.sessions (
  token_hash text PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES kurjeris.players(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_expiry ON kurjeris.sessions (expires_at);
CREATE INDEX sessions_player ON kurjeris.sessions (player_id);

CREATE TABLE kurjeris.admin_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_id uuid REFERENCES kurjeris.players(id) ON DELETE SET NULL,
  action text NOT NULL,
  details jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE kurjeris.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE kurjeris.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kurjeris.admin_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA kurjeris FROM PUBLIC, anon, authenticated;

COMMIT;
