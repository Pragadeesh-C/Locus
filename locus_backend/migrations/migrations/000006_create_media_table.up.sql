CREATE TABLE media_files (
    id             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    filename       TEXT NOT NULL,
    duration       TEXT,
    file_size      BIGINT NOT NULL,
    source_storage TEXT NOT NULL DEFAULT 'Hub Storage',
    mime_type      TEXT NOT NULL,
    storage_path   TEXT NOT NULL,
    thumbnail_path TEXT,
    created_at     TIMESTAMPTZ DEFAULT now()
);