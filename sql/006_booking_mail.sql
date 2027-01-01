BEGIN;
SET LOCAL lock_timeout='4s';
CREATE TABLE IF NOT EXISTS cwe.mail_settings(
 project_id uuid PRIMARY KEY REFERENCES cwe.booking_settings(project_id),
 mode text NOT NULL DEFAULT 'off' CHECK(mode IN ('off','test','live')),
 sender text NOT NULL, address text NOT NULL,
 ink text NOT NULL, accent text NOT NULL
);
CREATE TABLE IF NOT EXISTS cwe.mail_jobs(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES cwe.mail_settings(project_id),
 lead_id uuid NOT NULL REFERENCES cwe.booking_leads(id),
 rev integer NOT NULL, event text NOT NULL, target text NOT NULL, user_id uuid,
 FOREIGN KEY(project_id,user_id) REFERENCES cwe.booking_users(project_id,id),
 starts timestamptz, mode text NOT NULL CHECK(mode IN ('test','live')),
 status text NOT NULL CHECK(status IN ('queued','processing','sent','failed','unknown','skipped','simulated')),
 due_at timestamptz NOT NULL, attempts integer NOT NULL DEFAULT 0,
 code text, created timestamptz NOT NULL DEFAULT now(), updated timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS mail_once ON cwe.mail_jobs(lead_id,rev,event,target,coalesce(user_id,'00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX IF NOT EXISTS mail_due ON cwe.mail_jobs(due_at) WHERE status='queued';
CREATE INDEX IF NOT EXISTS mail_recent ON cwe.mail_jobs(project_id,created DESC);
REVOKE ALL ON cwe.mail_settings,cwe.mail_jobs FROM PUBLIC;
COMMIT;
