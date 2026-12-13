CREATE TABLE job_application (
 id uuid PRIMARY KEY,
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 body jsonb NOT NULL CHECK (jsonb_typeof(body)='object'),
 revision integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX job_application_owner_updated ON job_application(user_id,updated_at DESC);
