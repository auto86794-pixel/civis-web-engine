BEGIN;
CREATE TABLE IF NOT EXISTS cwe.design_versions(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES cwe.projects(id),
  rev integer NOT NULL CHECK(rev>0),
  theme text NOT NULL CHECK(theme IN ('A','B')),
  plan jsonb NOT NULL CHECK(jsonb_typeof(plan)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id,rev)
);
CREATE TABLE IF NOT EXISTS cwe.design_notes(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES cwe.projects(id),
  body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000),
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS design_notes_project ON cwe.design_notes(project_id,created_at);
CREATE TABLE IF NOT EXISTS cwe.design_reviews(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES cwe.projects(id),
  versions uuid[] NOT NULL CHECK(cardinality(versions) BETWEEN 1 AND 2),
  passhash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  decision text CHECK(decision IN ('approve','changes')),
  chosen uuid REFERENCES cwe.design_versions(id),
  feedback text,
  decided_at timestamptz,
  CHECK(chosen IS NULL OR chosen=ANY(versions))
);
CREATE INDEX IF NOT EXISTS design_reviews_project ON cwe.design_reviews(project_id,created_at);
REVOKE ALL ON cwe.design_versions,cwe.design_notes,cwe.design_reviews FROM PUBLIC;
COMMIT;
