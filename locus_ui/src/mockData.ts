import type {
  Device,
  ClipboardEntry,
  FileTransfer,
  DropZoneFile,
  PublicShare,
  MediaFile,
} from './types';

export const currentDeviceId = 'dev-1';

export const devices: Device[] = [
  {
    id: 'dev-1',
    name: 'macbook-pro',
    type: 'laptop',
    status: 'online',
    lastSeen: new Date().toISOString(),
    tailscaleIp: '100.64.0.1',
    os: 'macOS 15.2',
    isCurrent: true,
  },
  {
    id: 'dev-2',
    name: 'pixel-8',
    type: 'phone',
    status: 'online',
    lastSeen: new Date(Date.now() - 120000).toISOString(),
    tailscaleIp: '100.64.0.2',
    os: 'Android 15',
    isCurrent: false,
  },
  {
    id: 'dev-3',
    name: 'homelab',
    type: 'server',
    status: 'online',
    lastSeen: new Date(Date.now() - 30000).toISOString(),
    tailscaleIp: '100.64.0.3',
    os: 'Debian 13',
    isCurrent: false,
  },
  {
    id: 'dev-4',
    name: 'ipad-air',
    type: 'tablet',
    status: 'offline',
    lastSeen: new Date(Date.now() - 7200000).toISOString(),
    tailscaleIp: '100.64.0.4',
    os: 'iPadOS 18',
    isCurrent: false,
  },
  {
    id: 'dev-5',
    name: 'work-desktop',
    type: 'laptop',
    status: 'online',
    lastSeen: new Date(Date.now() - 60000).toISOString(),
    tailscaleIp: '100.64.0.5',
    os: 'Ubuntu 24.04',
    isCurrent: false,
  },
  {
    id: 'dev-6',
    name: 'browser-session',
    type: 'browser',
    status: 'offline',
    lastSeen: new Date(Date.now() - 86400000).toISOString(),
    tailscaleIp: '100.64.0.6',
    os: 'Chrome 131',
    isCurrent: false,
  },
];

export const clipboardEntries: ClipboardEntry[] = [
  {
    id: 'clip-1',
    text: 'ssh root@homelab.tail "docker compose up -d"',
    sourceDevice: 'dev-1',
    targetDevices: ['dev-3'],
    visibility: 'private',
    status: 'delivered',
    ttl: '15m',
    createdAt: new Date(Date.now() - 300000).toISOString(),
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  },
  {
    id: 'clip-2',
    text: 'https://github.com/tailscale/tailscale/pull/12345',
    sourceDevice: 'dev-5',
    targetDevices: ['dev-1', 'dev-2'],
    visibility: 'private',
    status: 'pending',
    ttl: '1h',
    createdAt: new Date(Date.now() - 60000).toISOString(),
    expiresAt: new Date(Date.now() + 3540000).toISOString(),
  },
  {
    id: 'clip-3',
    text: 'export KUBECONFIG=~/.kube/config-homelab\nkubectl get pods -A',
    sourceDevice: 'dev-1',
    targetDevices: ['dev-3'],
    visibility: 'private',
    status: 'failed',
    ttl: '5m',
    createdAt: new Date(Date.now() - 600000).toISOString(),
    expiresAt: new Date(Date.now() - 300000).toISOString(),
  },
  {
    id: 'clip-4',
    text: 'Meeting notes: Discussed migration plan for postgres cluster. Target date: March 15.',
    sourceDevice: 'dev-1',
    targetDevices: [],
    visibility: 'shared',
    status: 'delivered',
    ttl: '24h',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    expiresAt: new Date(Date.now() + 84600000).toISOString(),
  },
  {
    id: 'clip-5',
    text: 'API key for staging: sk-test-abc123def456ghi789',
    sourceDevice: 'dev-5',
    targetDevices: [],
    visibility: 'shared',
    status: 'delivered',
    ttl: '6h',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    expiresAt: new Date(Date.now() + 18000000).toISOString(),
  },
  {
    id: 'clip-6',
    text: 'curl -X POST https://api.example.com/webhook -H "Authorization: Bearer token"',
    sourceDevice: 'dev-1',
    targetDevices: [],
    visibility: 'public',
    status: 'delivered',
    ttl: '7d',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    expiresAt: new Date(Date.now() + 597600000).toISOString(),
    publicUrl: 'https://locus.local/public/clip-6',
  },
  {
    id: 'clip-7',
    text: '#!/bin/bash\necho "Hello from Locus"\ndate +%s',
    sourceDevice: 'dev-3',
    targetDevices: [],
    visibility: 'public',
    status: 'delivered',
    ttl: '24h',
    createdAt: new Date(Date.now() - 10800000).toISOString(),
    expiresAt: new Date(Date.now() + 75600000).toISOString(),
    publicUrl: 'https://locus.local/public/clip-7',
  },
];

export const fileTransfers: FileTransfer[] = [
  {
    id: 'ft-1',
    filename: 'docker-compose.yml',
    fileSize: 2048,
    sourceDevice: 'dev-1',
    targetDevices: ['dev-3'],
    visibility: 'private',
    status: 'completed',
    progress: 100,
    createdAt: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: 'ft-2',
    filename: 'screenshot-2025-02-14.png',
    fileSize: 1536000,
    sourceDevice: 'dev-2',
    targetDevices: ['dev-1'],
    visibility: 'private',
    status: 'in_progress',
    progress: 67,
    createdAt: new Date(Date.now() - 120000).toISOString(),
  },
  {
    id: 'ft-3',
    filename: 'backup-db-20250214.sql.gz',
    fileSize: 52428800,
    sourceDevice: 'dev-3',
    targetDevices: ['dev-1', 'dev-5'],
    visibility: 'private',
    status: 'pending',
    progress: 0,
    createdAt: new Date(Date.now() - 30000).toISOString(),
  },
  {
    id: 'ft-4',
    filename: 'config.toml',
    fileSize: 512,
    sourceDevice: 'dev-1',
    targetDevices: ['dev-4'],
    visibility: 'private',
    status: 'failed',
    progress: 23,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'ft-5',
    filename: 'presentation-final.pdf',
    fileSize: 8192000,
    sourceDevice: 'dev-5',
    targetDevices: ['dev-1'],
    visibility: 'private',
    status: 'completed',
    progress: 100,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

export const dropZoneFiles: DropZoneFile[] = [
  {
    id: 'dz-1',
    filename: 'team-notes.md',
    fileSize: 4096,
    uploadedBy: 'dev-1',
    uploadedAt: new Date(Date.now() - 86400000).toISOString(),
    mimeType: 'text/markdown',
  },
  {
    id: 'dz-2',
    filename: 'infra-diagram.svg',
    fileSize: 32768,
    uploadedBy: 'dev-5',
    uploadedAt: new Date(Date.now() - 172800000).toISOString(),
    mimeType: 'image/svg+xml',
  },
  {
    id: 'dz-3',
    filename: 'env-staging.tar.gz',
    fileSize: 10485760,
    uploadedBy: 'dev-3',
    uploadedAt: new Date(Date.now() - 43200000).toISOString(),
    mimeType: 'application/gzip',
  },
  {
    id: 'dz-4',
    filename: 'keystore.jks',
    fileSize: 2048,
    uploadedBy: 'dev-1',
    uploadedAt: new Date(Date.now() - 259200000).toISOString(),
    mimeType: 'application/octet-stream',
  },
  {
    id: 'dz-5',
    filename: 'deploy-script.sh',
    fileSize: 1024,
    uploadedBy: 'dev-3',
    uploadedAt: new Date(Date.now() - 3600000).toISOString(),
    mimeType: 'text/x-shellscript',
  },
];

export const publicShares: PublicShare[] = [
  {
    id: 'ps-1',
    type: 'clipboard',
    name: 'Webhook curl command',
    preview: 'curl -X POST https://api.example.com/webhook...',
    publicUrl: 'https://locus.local/public/clip-6',
    createdBy: 'dev-1',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    expiresAt: new Date(Date.now() + 597600000).toISOString(),
    accessCount: 12,
  },
  {
    id: 'ps-2',
    type: 'clipboard',
    name: 'Shell script snippet',
    preview: '#!/bin/bash\necho "Hello from Locus"...',
    publicUrl: 'https://locus.local/public/clip-7',
    createdBy: 'dev-3',
    createdAt: new Date(Date.now() - 10800000).toISOString(),
    expiresAt: new Date(Date.now() + 75600000).toISOString(),
    accessCount: 3,
  },
  {
    id: 'ps-3',
    type: 'file',
    name: 'architecture-overview.pdf',
    publicUrl: 'https://locus.local/public/file-arch',
    createdBy: 'dev-1',
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    expiresAt: new Date(Date.now() + 345600000).toISOString(),
    accessCount: 47,
  },
  {
    id: 'ps-4',
    type: 'file',
    name: 'setup-guide.md',
    publicUrl: 'https://locus.local/public/file-setup',
    createdBy: 'dev-5',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    expiresAt: new Date(Date.now() + 432000000).toISOString(),
    accessCount: 89,
  },
];

export const mediaFiles: MediaFile[] = [
  {
    id: 'media-1',
    filename: 'screen-recording-deploy.mp4',
    duration: '2:34',
    fileSize: 15728640,
    sourceStorage: 'Hub Storage',
    mimeType: 'video/mp4',
    url: '',
  },
  {
    id: 'media-2',
    filename: 'demo-clip.webm',
    duration: '0:45',
    fileSize: 4194304,
    sourceStorage: 'Hub Storage',
    mimeType: 'video/webm',
    url: '',
  },
  {
    id: 'media-3',
    filename: 'architecture-walkthrough.mp4',
    duration: '12:08',
    fileSize: 104857600,
    sourceStorage: 'Hub Storage',
    mimeType: 'video/mp4',
    url: '',
  },
  {
    id: 'media-4',
    filename: 'podcast-episode-42.mp3',
    duration: '45:12',
    fileSize: 52428800,
    sourceStorage: 'Hub Storage',
    mimeType: 'audio/mpeg',
    url: '',
  },
  {
    id: 'media-5',
    filename: 'notification-sound.wav',
    duration: '0:03',
    fileSize: 65536,
    sourceStorage: 'Hub Storage',
    mimeType: 'audio/wav',
    url: '',
  },
  {
    id: 'media-6',
    filename: 'infra-screenshot.png',
    fileSize: 2097152,
    sourceStorage: 'Hub Storage',
    mimeType: 'image/png',
    url: '',
  },
];

export function getDeviceName(id: string): string {
  return devices.find((d) => d.id === id)?.name ?? id;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function timeAgo(dateStr: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / 1000
  );
  if (seconds < 0) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function timeRemaining(dateStr: string): string {
  const ms = new Date(dateStr).getTime() - Date.now();
  if (ms <= 0) return 'expired';
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}
