ALTER TABLE invitation ADD COLUMN requested_at timestamptz, ADD COLUMN referred_by text REFERENCES "user"(id) ON DELETE CASCADE;
CREATE INDEX registration_recent ON invitation(requested_at) WHERE requested_at IS NOT NULL;
ALTER TABLE email_subscription ALTER COLUMN enabled SET DEFAULT false,
 ADD COLUMN terms_version text, ADD COLUMN accepted_at timestamptz, ADD COLUMN opted_in_at timestamptz, ADD COLUMN previous_enabled boolean;
UPDATE email_subscription SET previous_enabled=enabled,enabled=false;
ALTER TABLE email_subscription ADD CONSTRAINT explicit_consent CHECK (NOT enabled OR opted_in_at IS NOT NULL);
