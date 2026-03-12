CREATE TABLE file_transfers (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    filename TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    source_device TEXT NOT NULL REFERENCES devices(tailscale_id),
    visibility TEXT NOT NULL CHECK (visibility IN ('private', 'shared', 'public')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
    progress INT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    storage_path TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    public_url TEXT
);

CREATE TABLE transfer_targets (
    transfer_id TEXT NOT NULL REFERENCES file_transfers(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL REFERENCES devices(tailscale_id),
    PRIMARY KEY (transfer_id, device_id)
);