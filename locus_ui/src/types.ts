export type DeviceType = 'laptop' | 'phone' | 'server' | 'browser' | 'tablet';
export type DeviceStatus = 'online' | 'offline';
export type Visibility = 'private' | 'shared' | 'public';
export type TransferStatus = 'pending' | 'in_progress' | 'completed' | 'failed';
export type DeliveryStatus = 'pending' | 'delivered' | 'failed';
export type TTL = '5m' | '15m' | '1h' | '6h' | '24h' | '7d' | 'never';

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  lastSeen: string;
  tailscaleIp: string;
  os: string;
  isCurrent: boolean;
}

export interface ClipboardEntry {
  id: string;
  text: string;
  sourceDevice: string;
  targetDevices: string[];
  visibility: Visibility;
  status: DeliveryStatus;
  ttl: TTL;
  createdAt: string;
  expiresAt: string;
  publicUrl?: string;
}

export interface FileTransfer {
  id: string;
  filename: string;
  fileSize: number;
  sourceDevice: string;
  targetDevices: string[];
  visibility: Visibility;
  status: TransferStatus;
  progress: number;
  createdAt: string;
  publicUrl?: string;
}

export interface DropZoneFile {
  id: string;
  filename: string;
  fileSize: number;
  uploadedBy: string;
  uploadedAt: string;
  mimeType: string;
}

export interface PublicShare {
  id: string;
  type: 'file' | 'clipboard';
  name: string;
  preview?: string;
  publicUrl: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  accessCount: number;
}

export interface MediaFile {
  id: string;
  filename: string;
  duration?: string;
  fileSize: number;
  sourceStorage: string;
  mimeType: string;
  thumbnailUrl?: string;
  url: string;
}

export interface ActivityEvent {
  id: string;
  type: string;
  sourceId: string;
  targetId?: string;
  label: string;
  visibility?: Visibility;
  ts: string;
}
