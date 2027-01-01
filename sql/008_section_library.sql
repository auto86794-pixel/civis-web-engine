BEGIN;
SET LOCAL lock_timeout='4s';
CREATE TABLE IF NOT EXISTS cwe.section_library(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 90),
 content jsonb NOT NULL CHECK(jsonb_typeof(content)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON cwe.section_library FROM PUBLIC;
COMMIT;
