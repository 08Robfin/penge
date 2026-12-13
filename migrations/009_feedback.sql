CREATE TABLE penge_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('bug','idea')),
 message text NOT NULL CHECK (length(btrim(message)) BETWEEN 5 AND 2000),
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','active','done')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX penge_feedback_recent ON penge_feedback(created_at DESC,id DESC);
CREATE INDEX penge_feedback_owner ON penge_feedback(user_id);
