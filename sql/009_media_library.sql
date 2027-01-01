BEGIN;
SET LOCAL lock_timeout='4s';
CREATE TABLE IF NOT EXISTS cwe.media_library (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 90),
 alt text NOT NULL DEFAULT '' CHECK (char_length(alt)<=180),
 folder text NOT NULL CHECK (folder IN ('finance','estate','auto','office','health','beauty','build','dining','other')),
 tags text NOT NULL DEFAULT '' CHECK (char_length(tags)<=180),
 favorite boolean NOT NULL DEFAULT false,
 image bytea NOT NULL CHECK (octet_length(image) BETWEEN 1 AND 480000),
 thumb bytea NOT NULL CHECK (octet_length(thumb) BETWEEN 1 AND 40000),
 digest text NOT NULL UNIQUE CHECK (char_length(digest)=64),
 revision integer NOT NULL DEFAULT 1 CHECK (revision>0),
 created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON cwe.media_library FROM PUBLIC;
COMMIT;
