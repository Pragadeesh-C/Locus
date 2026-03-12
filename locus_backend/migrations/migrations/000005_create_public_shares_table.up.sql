CREATE TABLE public_shares (
    id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    type         TEXT NOT NULL CHECK (type IN ('file', 'clipboard')),
    source_id    TEXT NOT NULL,
    name         TEXT NOT NULL,
    preview      TEXT,
    public_url   TEXT UNIQUE NOT NULL,
    created_by   TEXT NOT NULL REFERENCES devices(tailscale_id),
    created_at   TIMESTAMPTZ DEFAULT now(),
    expires_at   TIMESTAMPTZ NOT NULL,
    access_count INT DEFAULT 0
);