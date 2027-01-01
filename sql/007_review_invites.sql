BEGIN;
SET LOCAL lock_timeout='4s';
ALTER TABLE cwe.design_reviews
 ADD COLUMN IF NOT EXISTS alternative boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS invite_state text CHECK(invite_state IN ('test','sending','accepted','failed','unknown')),
 ADD COLUMN IF NOT EXISTS invite_at timestamptz;
COMMIT;
