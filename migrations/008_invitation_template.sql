CREATE TABLE invitation_template (
 id integer PRIMARY KEY CHECK (id=1),
 body jsonb NOT NULL CHECK (jsonb_typeof(body)='object'),
 revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
