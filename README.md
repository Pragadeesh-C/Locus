# Locus

Cross-device clipboard, file sharing, and media hub over [Tailscale](https://tailscale.com).

Locus turns your Tailscale network into a unified workspace — sync clipboards, transfer files, stream media, and generate public share links across all your devices in real time.

![Go](https://img.shields.io/badge/Go-1.23+-00ADD8?logo=go&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql&logoColor=white)
![Tailscale](https://img.shields.io/badge/Tailscale-Mesh-000?logo=tailscale)

## Features

- **Device Topology** — Auto-discovers devices via Tailscale LocalAPI and renders an interactive SVG network map with real-time status
- **Clipboard Sync** — Instant cross-device clipboard sharing with private (device-to-device) and shared (hub-stored) visibility modes
- **File Transfers** — Peer-to-peer file transfers with real-time progress tracking via Server-Sent Events
- **Drop Zone** — Shared file storage accessible to all devices on the network
- **Media Library** — Automatic indexing of uploaded media with in-browser streaming, custom playback controls, and keyboard shortcuts
- **Public Shares** — Generate expiring public links for any clipboard entry or file, accessible outside the network via Tailscale Funnel
- **Activity Feed** — Event-driven audit log tracking all clipboard, transfer, upload, and share activity

## Architecture

```
┌──────────────────────────────────────────────────┐
│                  Tailscale Mesh                  │
├──────────┬───────────┬───────────┬───────────────┤
│ Device A │ Device B  │ Device C  │      ...      │
└────┬─────┴─────┬─────┴─────┬─────┘               │
     │           │           │                      │
     └───────────┴───────────┘                      │
                 │                                  │
          ┌──────▼──────┐      Tailscale Funnel     │
          │  Locus Hub  │◄──────────────────────────┘
          │ (Go + React)│
          └──────┬──────┘
                 │
          ┌──────▼──────┐
          │ PostgreSQL  │
          └─────────────┘
```

**Backend:** Go · Gin · Repository-Service-Handler · Event Bus · SSE · slog

**Frontend:** React · TypeScript · Vite · Tailwind CSS

## Prerequisites

- [Go](https://go.dev) 1.23+
- [Node.js](https://nodejs.org) 20+
- [PostgreSQL](https://www.postgresql.org) 15+
- [Tailscale](https://tailscale.com) installed and running on the hub machine

## Setup

### 1. Clone

```bash
git clone https://github.com/Pragadeesh-C/locus.git
cd locus
```

### 2. Database

```bash
createdb locus
```

### 3. Backend

```bash
cd locus_backend
cp .env.example .env   # edit with your credentials
go run ./cmd/server
```

Migrations run automatically on startup.

### 4. Frontend

```bash
cd locus_ui
npm install
npm run dev
```

Open `http://localhost:5173` — Vite proxies API requests to the backend.

## Configuration

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | *(required)* |
| `TAILSCALE_TAILNET_ID` | Your Tailscale tailnet identifier | *(required)* |
| `TAILSCALE_ACCESS_TOKEN` | Tailscale API access token | *(required)* |
| `SERVER_PORT` | Backend server port | `8080` |
| `SERVER_GIN_MODE` | Gin run mode (`debug` / `release`) | `debug` |
| `STORAGE_PATH` | File storage directory | `./data` |
| `PUBLIC_BASE_URL` | Base URL for public share links | — |

## Project Structure

```
locus_backend/
├── cmd/server/          # Entrypoint
├── internal/
│   ├── api/
│   │   ├── handler/     # HTTP handlers
│   │   ├── middleware/   # Auth & logging
│   │   └── server.go    # Route wiring
│   ├── config/          # Environment configuration
│   ├── db/              # Database connection & migrations
│   ├── events/          # Event bus & SSE
│   ├── model/           # Data structures
│   ├── repository/      # Database operations
│   ├── service/         # Business logic
│   ├── storage/         # File storage
│   └── tailscale/       # Tailscale LocalAPI client
├── migrations/          # SQL migrations
├── go.mod
└── go.sum

locus_ui/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Route-level pages
│   ├── api.ts           # API client
│   ├── types.ts         # TypeScript types
│   ├── utils.ts         # Helpers
│   └── App.tsx          # Router & layout
├── package.json
└── vite.config.ts
```

## License

MIT
