-- Kurjerių užsakymų sistemos lentelė. Gyva rinka laikoma serverio atmintyje,
-- o ši lentelė saugo užsakymų įrašus (istoriją/auditą). Pinigai – players.balance_cents.
BEGIN;

CREATE TABLE kurjeris.orders (
  id uuid PRIMARY KEY,
  status text NOT NULL CHECK (status IN
    ('AVAILABLE','ACCEPTED','PICKED_UP','DELIVERED','EXPIRED','CANCELLED')),
  venue_id text NOT NULL,
  pickup_x double precision NOT NULL,
  pickup_y double precision NOT NULL,
  dropoff_x double precision NOT NULL,
  dropoff_y double precision NOT NULL,
  route_meters integer NOT NULL CHECK (route_meters >= 0),
  base_reward_cents integer NOT NULL CHECK (base_reward_cents >= 0),
  reward_cents integer NOT NULL CHECK (reward_cents >= 0),
  player_id uuid REFERENCES kurjeris.players(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  reserved_until timestamptz
);

-- Vienas aktyvus užsakymas vienam žaidėjui.
CREATE UNIQUE INDEX orders_one_active ON kurjeris.orders (player_id)
  WHERE status IN ('ACCEPTED','PICKED_UP') AND player_id IS NOT NULL;
CREATE INDEX orders_status ON kurjeris.orders (status);
CREATE INDEX orders_player ON kurjeris.orders (player_id);

ALTER TABLE kurjeris.orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA kurjeris FROM PUBLIC, anon, authenticated;

COMMIT;
