package model

import "time"

type Device struct {
	TailscaleID string     `json:"id"`
	Name        string     `json:"name"`
	Type        string     `json:"type"`
	Status      string     `json:"status"`
	OS          string     `json:"os"`
	TailscaleIP string     `json:"tailscaleIp"`
	LastSeen    *time.Time `json:"lastSeen"`
	CreatedAt   time.Time  `json:"createdAt"`
	IsCurrent   bool       `json:"isCurrent"` // computed per-request, not stored
}

type ClipboardEntry struct {
	ID            string    `json:"id"`
	Text          string    `json:"text"`
	SourceDevice  string    `json:"sourceDevice"`
	TargetDevices []string  `json:"targetDevices"`
	Visibility    string    `json:"visibility"`
	Status        string    `json:"status"`
	TTL           string    `json:"ttl"`
	CreatedAt     time.Time `json:"createdAt"`
	ExpiresAt     time.Time `json:"expiresAt"`
	PublicURL     *string   `json:"publicUrl"`
}

type FileTransfer struct {
	ID            string    `json:"id"`
	Filename      string    `json:"filename"`
	FileSize      int64     `json:"fileSize"`
	SourceDevice  string    `json:"sourceDevice"`
	TargetDevices []string  `json:"targetDevices"`
	Visibility    string    `json:"visibility"`
	Status        string    `json:"status"`
	Progress      int       `json:"progress"`
	CreatedAt     time.Time `json:"createdAt"`
	PublicURL     *string   `json:"publicUrl"`
	StoragePath   string    `json:"-"`
}

type DropZoneFile struct {
	ID          string    `json:"id"`
	Filename    string    `json:"filename"`
	FileSize    int64     `json:"fileSize"`
	UploadedBy  string    `json:"uploadedBy"`
	UploadedAt  time.Time `json:"uploadedAt"`
	MimeType    string    `json:"mimeType"`
	StoragePath string    `json:"-"` // internal, not sent to client
}

type PublicShare struct {
	ID          string    `json:"id"`
	Type        string    `json:"type"`
	SourceID    string    `json:"sourceId,omitempty"`
	Name        string    `json:"name"`
	Preview     *string   `json:"preview"`
	PublicURL   string    `json:"publicUrl"`
	CreatedBy   string    `json:"createdBy"`
	CreatedAt   time.Time `json:"createdAt"`
	ExpiresAt   time.Time `json:"expiresAt"`
	AccessCount int       `json:"accessCount"`
}

type MediaFile struct {
	ID            string    `json:"id"`
	Filename      string    `json:"filename"`
	Duration      *string   `json:"duration"`
	FileSize      int64     `json:"fileSize"`
	SourceStorage string    `json:"sourceStorage"`
	MimeType      string    `json:"mimeType"`
	ThumbnailURL  *string   `json:"thumbnailUrl"`
	URL           string    `json:"url"`
	StoragePath   string    `json:"-"`
	ThumbnailPath *string   `json:"-"`
	CreatedAt     time.Time `json:"createdAt"`
}

type ActivityEvent struct {
	ID         string    `json:"id"`
	Type       string    `json:"type"`
	SourceID   string    `json:"sourceId"`
	TargetID   *string   `json:"targetId"`
	Label      string    `json:"label"`
	Visibility *string   `json:"visibility"`
	CreatedAt  time.Time `json:"ts"`
}
