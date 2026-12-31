BEGIN;
SET LOCAL lock_timeout = '4s';
ALTER TABLE cwe.design_reviews
  ADD COLUMN IF NOT EXISTS open_count bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS first_opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_opened_at timestamptz;
COMMIT;
