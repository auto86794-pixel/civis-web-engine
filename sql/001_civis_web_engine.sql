-- Cívis Web Engine 1.1.0 / kizárólag a projekt saját PostgreSQL adatbázisához
BEGIN;
CREATE SCHEMA IF NOT EXISTS cwe;
REVOKE ALL ON SCHEMA cwe FROM PUBLIC;

CREATE TABLE IF NOT EXISTS cwe.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  domain text NOT NULL UNIQUE CHECK (domain = lower(domain) AND char_length(domain) BETWEEN 3 AND 253),
  version text NOT NULL CHECK (char_length(version) BETWEEN 1 AND 48),
  status text NOT NULL CHECK (status IN ('Tervezés', 'Fejlesztés', 'Tesztelés', 'Átadva')),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cwe.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES cwe.projects(id) ON DELETE RESTRICT,
  path text NOT NULL CHECK (left(path,1) = '/' AND char_length(path) BETWEEN 1 AND 500),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 250),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 1500),
  indexable boolean NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, path)
);

CREATE TABLE IF NOT EXISTS cwe.sessions (
  token_hash text PRIMARY KEY CHECK (char_length(token_hash) = 64),
  credential_id text NOT NULL CHECK (char_length(credential_id) = 64),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS cwe_sessions_expiry ON cwe.sessions (expires_at);

CREATE TABLE IF NOT EXISTS cwe.login_limits (
  bucket text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 1,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS cwe_limits_expiry ON cwe.login_limits (expires_at);
COMMIT;
