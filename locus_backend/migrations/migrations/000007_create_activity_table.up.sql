CREATE TABLE activity_events (
    id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    type        TEXT NOT NULL,
    source_id   TEXT NOT NULL,
    target_id   TEXT,
    label       TEXT NOT NULL,
    visibility  TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_activity_created ON activity_events(created_at DESC);