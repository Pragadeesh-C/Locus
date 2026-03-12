CREATE TABLE devices (
    tailscale_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    os TEXT,
    tailscale_ip TEXT,
    last_seen TIMESTAMP,
    created_at TIMESTAMP DEFAULT now()
);