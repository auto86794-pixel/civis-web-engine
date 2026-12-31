BEGIN;
SET LOCAL lock_timeout = '4s';
CREATE TABLE IF NOT EXISTS cwe.booking_settings(
 project_id uuid PRIMARY KEY REFERENCES cwe.projects(id),
 brand text NOT NULL, privacy text NOT NULL,
 enabled boolean NOT NULL DEFAULT false,
 personal boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS cwe.booking_users(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES cwe.booking_settings(project_id),
 name text NOT NULL, email text NOT NULL, passhash text NOT NULL,
 manager boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT true,
 UNIQUE(project_id,email), UNIQUE(project_id,id)
);
CREATE TABLE IF NOT EXISTS cwe.booking_sessions(
 digest text PRIMARY KEY, user_id uuid NOT NULL REFERENCES cwe.booking_users(id), expires timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS booking_expiry ON cwe.booking_sessions(expires);
CREATE TABLE IF NOT EXISTS cwe.booking_slots(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES cwe.booking_settings(project_id),
 owner_id uuid, starts timestamptz NOT NULL,
 FOREIGN KEY(project_id,owner_id) REFERENCES cwe.booking_users(project_id,id),
 UNIQUE(project_id,id,starts)
);
CREATE UNIQUE INDEX IF NOT EXISTS booking_calendar ON cwe.booking_slots(project_id,starts,coalesce(owner_id,'00000000-0000-0000-0000-000000000000'::uuid));
CREATE TABLE IF NOT EXISTS cwe.booking_leads(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES cwe.booking_settings(project_id),
 name text NOT NULL, phone text NOT NULL, email text NOT NULL, note text NOT NULL,
 consent_url text NOT NULL, created timestamptz NOT NULL DEFAULT now(),
 slot_id uuid, starts timestamptz, assigned uuid,
 stage text NOT NULL DEFAULT 'new' CHECK(stage IN ('new','assigned','confirmed','done','cancelled')),
 rev integer NOT NULL DEFAULT 1,
 CHECK ((slot_id IS NULL)=(starts IS NULL)),
 FOREIGN KEY(project_id,slot_id,starts) REFERENCES cwe.booking_slots(project_id,id,starts),
 FOREIGN KEY(project_id,assigned) REFERENCES cwe.booking_users(project_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS booking_reserved ON cwe.booking_leads(slot_id) WHERE stage <> 'cancelled';
CREATE UNIQUE INDEX IF NOT EXISTS booking_busy ON cwe.booking_leads(assigned,starts) WHERE stage <> 'cancelled';
CREATE INDEX IF NOT EXISTS booking_inbox ON cwe.booking_leads(project_id,created DESC);
REVOKE ALL ON cwe.booking_settings,cwe.booking_users,cwe.booking_sessions,cwe.booking_slots,cwe.booking_leads FROM PUBLIC;
COMMIT;
