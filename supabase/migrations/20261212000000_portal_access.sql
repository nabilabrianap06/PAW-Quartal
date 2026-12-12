CREATE TABLE quartal.accounts (
  email text PRIMARY KEY,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('donor', 'panit', 'acara', 'inspector', 'admin')),
  role_version integer NOT NULL DEFAULT 0
);

CREATE TABLE quartal.sessions (
  token_hash text PRIMARY KEY,
  email text NOT NULL REFERENCES quartal.accounts(email) ON DELETE CASCADE,
  expires_at bigint NOT NULL,
  portal_until bigint NOT NULL DEFAULT 0,
  portal_version integer NOT NULL DEFAULT -1
);

CREATE INDEX sessions_expiry ON quartal.sessions(expires_at);

CREATE TABLE quartal.auth_attempts (
  scope text NOT NULL,
  email text NOT NULL REFERENCES quartal.accounts(email) ON DELETE CASCADE,
  attempts integer NOT NULL,
  locked_until bigint NOT NULL,
  PRIMARY KEY (scope, email)
);

ALTER TABLE quartal.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quartal.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quartal.auth_attempts ENABLE ROW LEVEL SECURITY;
