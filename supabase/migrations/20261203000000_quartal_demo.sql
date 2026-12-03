CREATE SCHEMA quartal;
REVOKE ALL ON SCHEMA quartal FROM PUBLIC;

CREATE TABLE quartal.stage_updates (
  animal_id text NOT NULL,
  stage smallint NOT NULL CHECK (stage BETWEEN 1 AND 7),
  recorded_at bigint NOT NULL,
  PRIMARY KEY (animal_id, stage)
);

CREATE TABLE quartal.photos (
  id uuid PRIMARY KEY,
  animal_id text NOT NULL,
  stage smallint NOT NULL,
  digest text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 5242880),
  upload_order bigint GENERATED ALWAYS AS IDENTITY,
  FOREIGN KEY (animal_id, stage) REFERENCES quartal.stage_updates (animal_id, stage),
  UNIQUE (animal_id, stage, digest)
);

CREATE TABLE quartal.redemptions (
  coupon_id text NOT NULL,
  week_start bigint NOT NULL,
  redeemed_at bigint NOT NULL,
  PRIMARY KEY (coupon_id, week_start)
);

ALTER TABLE quartal.stage_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE quartal.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE quartal.redemptions ENABLE ROW LEVEL SECURITY;
