CREATE TABLE quartal.inspections (
  number bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id uuid NOT NULL UNIQUE,
  code_prefix text NOT NULL,
  code text GENERATED ALWAYS AS (code_prefix || '-' || (number + 999)::text) STORED UNIQUE,
  payload jsonb NOT NULL
);

CREATE TABLE quartal.inspection_photos (
  id uuid PRIMARY KEY,
  inspection_id uuid NOT NULL REFERENCES quartal.inspections (id),
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 3670016)
);

ALTER TABLE quartal.inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE quartal.inspection_photos ENABLE ROW LEVEL SECURITY;
