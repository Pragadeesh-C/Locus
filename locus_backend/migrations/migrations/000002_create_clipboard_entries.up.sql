CREATE TABLE clipboard_entries (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    text TEXT NOT NULL,
    source_device TEXT NOT NULL REFERENCES devices(tailscale_id),
    visibility TEXT NOT NULL CHECK (visibility IN ('private', 'shared', 'public')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'failed')),
    ttl TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    public_url TEXT
);

CREATE TABLE clipboard_targets (
    entry_id TEXT NOT NULL REFERENCES clipboard_entries(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL REFERENCES devices(tailscale_id),
    PRIMARY KEY (entry_id, device_id)
);