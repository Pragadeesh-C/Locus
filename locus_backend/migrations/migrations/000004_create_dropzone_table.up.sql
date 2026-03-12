CREATE TABLE dropzone_files (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    filename TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    uploaded_by TEXT NOT NULL REFERENCES devices(tailscale_id),
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    mime_type TEXT NOT NULL,
    storage_path TEXT NOT NULL
);