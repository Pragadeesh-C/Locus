import type { Device, ClipboardEntry, FileTransfer, DropZoneFile, MediaFile, PublicShare, ActivityEvent } from './types';

// Reads from .env: VITE_API_URL=http://<tailscale-ip>:8080/api/v1
const API_BASE = import.meta.env.VITE_API_URL as string;

// ─── Error helper ────────────────────────────────────────────────
class ApiError extends Error {
    code: string;
    status: number;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
        this.name = 'ApiError';
    }
}

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { 'Content-Type': 'application/json', ...opts?.headers },
        ...opts,
    });

    if (!res.ok) {
        let code = 'UNKNOWN';
        let message = res.statusText;
        try {
            const body = await res.json();
            if (body?.error) {
                code = body.error.code ?? code;
                message = body.error.message ?? message;
            }
        } catch {
            // ignore parse errors
        }
        throw new ApiError(res.status, code, message);
    }

    // 204 No Content
    if (res.status === 204) return undefined as T;

    return res.json() as T;
}

// ─── Devices ─────────────────────────────────────────────────────
export async function fetchDevices(): Promise<Device[]> {
    const data = await request<{ devices: Device[] }>('/devices');
    return data.devices;
}

export async function fetchCurrentDevice(): Promise<Device> {
    return request<Device>('/devices/me');
}

// ─── Clipboard ───────────────────────────────────────────────────
export interface CreateClipboardRequest {
    text: string;
    targetDevices: string[];
    visibility: string;
    ttl: string;
}

export async function fetchClipboardEntries(
    visibility?: string,
    scope?: string
): Promise<ClipboardEntry[]> {
    const params = new URLSearchParams();
    if (visibility) params.set('visibility', visibility);
    if (scope) params.set('scope', scope);
    const qs = params.toString();
    const data = await request<{ entries: ClipboardEntry[] }>(
        `/clipboard${qs ? '?' + qs : ''}`
    );
    return data.entries;
}

export async function createClipboardEntry(
    req: CreateClipboardRequest
): Promise<ClipboardEntry> {
    return request<ClipboardEntry>('/clipboard', {
        method: 'POST',
        body: JSON.stringify(req),
    });
}

export async function deleteClipboardEntry(id: string): Promise<void> {
    await request<void>(`/clipboard/${id}`, { method: 'DELETE' });
}

export async function resendClipboardEntry(
    id: string
): Promise<{ status: string }> {
    return request<{ status: string }>(`/clipboard/${id}/resend`, {
        method: 'POST',
    });
}

// ─── Transfers ───────────────────────────────────────────────────
export interface CreateTransferRequest {
    file: File;
    targetDevices: string[];
    visibility: string;
}

export async function fetchTransfers(
    visibility?: string,
    scope?: string
): Promise<FileTransfer[]> {
    const params = new URLSearchParams();
    if (visibility) params.set('visibility', visibility);
    if (scope) params.set('scope', scope);
    const qs = params.toString();
    const data = await request<{ transfers: FileTransfer[] }>(
        `/transfers${qs ? '?' + qs : ''}`
    );
    return data.transfers;
}

export async function createTransfer(
    req: CreateTransferRequest
): Promise<FileTransfer> {
    const form = new FormData();
    form.append('file', req.file);
    form.append('targetDevices', JSON.stringify(req.targetDevices));
    form.append('visibility', req.visibility);

    const res = await fetch(`${API_BASE}/transfers`, {
        method: 'POST',
        body: form,
    });

    if (!res.ok) {
        let code = 'UNKNOWN';
        let message = res.statusText;
        try {
            const body = await res.json();
            if (body?.error) {
                code = body.error.code ?? code;
                message = body.error.message ?? message;
            }
        } catch {
            // ignore
        }
        throw new ApiError(res.status, code, message);
    }

    return res.json() as Promise<FileTransfer>;
}

export async function deleteTransfer(id: string): Promise<void> {
    await request<void>(`/transfers/${id}`, { method: 'DELETE' });
}

export async function updateTransferProgress(
    id: string,
    progress: number
): Promise<{ progress: number }> {
    return request<{ progress: number }>(`/transfers/${id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ progress }),
    });
}

export function getTransferDownloadUrl(id: string): string {
    return `${API_BASE}/transfers/${id}/download`;
}

// ─── Drop Zone ───────────────────────────────────────────────────
export async function fetchDropZoneFiles(): Promise<DropZoneFile[]> {
    const data = await request<{ files: DropZoneFile[] }>('/dropzone');
    return data.files;
}

export async function uploadDropZoneFile(file: File): Promise<DropZoneFile> {
    const form = new FormData();
    form.append('file', file);

    const res = await fetch(`${API_BASE}/dropzone`, {
        method: 'POST',
        body: form,
    });

    if (!res.ok) {
        let code = 'UNKNOWN';
        let message = res.statusText;
        try {
            const body = await res.json();
            if (body?.error) {
                code = body.error.code ?? code;
                message = body.error.message ?? message;
            }
        } catch {
            // ignore
        }
        throw new ApiError(res.status, code, message);
    }

    return res.json() as Promise<DropZoneFile>;
}

export async function deleteDropZoneFile(id: string): Promise<void> {
    await request<void>(`/dropzone/${id}`, { method: 'DELETE' });
}

export function getDropZoneDownloadUrl(id: string): string {
    return `${API_BASE}/dropzone/${id}/download`;
}

// ─── Media ────────────────────────────────────────────────────────
export async function fetchMediaFiles(): Promise<MediaFile[]> {
    const data = await request<{ files: MediaFile[] }>('/media');
    return data.files;
}

export async function deleteMediaFile(id: string): Promise<void> {
    await request<void>(`/media/${id}`, { method: 'DELETE' });
}

export function getMediaStreamUrl(id: string): string {
    return `${API_BASE}/media/${id}/stream`;
}

export function getMediaThumbnailUrl(id: string): string {
    return `${API_BASE}/media/${id}/thumbnail`;
}

// ─── Shares ──────────────────────────────────────────────────────
export interface CreateShareRequest {
    type: 'clipboard' | 'file';
    sourceId: string;
    expiresIn: string;
}

export async function fetchShares(): Promise<PublicShare[]> {
    const data = await request<{ shares: PublicShare[] }>('/shares');
    return data.shares;
}

export async function createShare(req: CreateShareRequest): Promise<PublicShare> {
    return request<PublicShare>('/shares', {
        method: 'POST',
        body: JSON.stringify(req),
    });
}

export async function deleteShare(id: string): Promise<void> {
    await request<void>(`/shares/${id}`, { method: 'DELETE' });
}

// ─── Activity ────────────────────────────────────────────────────
export async function fetchActivity(limit?: number): Promise<ActivityEvent[]> {
    const params = limit ? `?limit=${limit}` : '';
    const data = await request<{ events: ActivityEvent[] }>(`/activity${params}`);
    return data.events;
}

// ─── Health ──────────────────────────────────────────────────────
export async function fetchHealth(): Promise<{
    status: string;
    uptime?: string;
    version?: string;
}> {
    return request('/health');
}

// ─── SSE ─────────────────────────────────────────────────────────
export function subscribeSSE(
    onEvent: (eventName: string, data: unknown) => void
): EventSource {
    const es = new EventSource(`${API_BASE}/events`);

    const eventTypes = [
        'clipboard.new',
        'clipboard.delivered',
        'transfer.progress',
        'transfer.complete',
        'device.online',
        'device.offline',
        'activity.new',
        'share.accessed',
    ];

    for (const type of eventTypes) {
        es.addEventListener(type, (e) => {
            try {
                const data = JSON.parse((e as MessageEvent).data);
                onEvent(type, data);
            } catch {
                // ignore parse errors
            }
        });
    }

    return es;
}
