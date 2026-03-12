package service

import (
	"context"
	"fmt"
	"time"

	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/google/uuid"
)

type ShareService struct {
	repo          *repository.ShareRepo
	clipboardRepo *repository.ClipboardRepo
	transferRepo  *repository.TransferRepo
	eventBus      *events.EventBus
	publicBaseURL string
}

func NewShareService(repo *repository.ShareRepo, clipboardRepo *repository.ClipboardRepo, transferRepo *repository.TransferRepo, eventBus *events.EventBus, publicShareRepo string) *ShareService {
	return &ShareService{
		repo:          repo,
		clipboardRepo: clipboardRepo,
		transferRepo:  transferRepo,
		eventBus:      eventBus,
		publicBaseURL: publicShareRepo,
	}
}

type CreateShareRequest struct {
	Type      string `json:"type"`
	SourceID  string `json:"sourceId"`
	ExpiresIn string `json:"expiresIn"`
}

func (s *ShareService) Create(ctx context.Context, req CreateShareRequest, createdBy string) (*model.PublicShare, error) {
	if req.Type != "clipboard" && req.Type != "file" {
		return nil, fmt.Errorf("type must be 'clipboard' or 'file'")
	}

	expiry, err := calcShareExpiry(req.ExpiresIn)
	if err != nil {
		return nil, err
	}

	name, preview, err := s.resolveSource(ctx, req.Type, req.SourceID)
	if err != nil {
		return nil, fmt.Errorf("source not found %w", err)
	}

	id := uuid.NewString()
	publicURL := s.publicBaseURL + "/api/v1/public/" + id

	share := &model.PublicShare{
		ID:          id,
		Type:        req.Type,
		SourceID:    req.SourceID,
		Name:        name,
		Preview:     preview,
		PublicURL:   publicURL,
		CreatedBy:   createdBy,
		CreatedAt:   time.Now().UTC(),
		ExpiresAt:   expiry,
		AccessCount: 0,
	}

	if err := s.repo.Create(ctx, share); err != nil {
		return nil, err
	}

	s.eventBus.Publish("share.created", share)
	return share, nil
}

func (s *ShareService) resolveSource(ctx context.Context, shareType, sourceID string) (name string, preview *string, err error) {
	switch shareType {
	case "clipboard":
		entry, err := s.clipboardRepo.GetByID(ctx, sourceID)
		if err != nil {
			return "", nil, err
		}
		name = entry.Text
		if len(name) > 60 {
			name = name[:60] + "..."
		}
		p := entry.Text
		if len(p) > 100 {
			p = p[:100] + "..."
		}
		return name, &p, nil
	case "file":
		transfer, err := s.transferRepo.GetByID(ctx, sourceID)
		if err != nil {
			return "", nil, err
		}
		return transfer.Filename, nil, nil
	default:
		return "", nil, fmt.Errorf("unsupported share type: %s", shareType)
	}
}

func (s *ShareService) GetAll(ctx context.Context) ([]model.PublicShare, error) {
	return s.repo.GetAll(ctx)
}

func (s *ShareService) Access(ctx context.Context, shareID string) (*model.PublicShare, any, error) {
	share, err := s.repo.GetByID(ctx, shareID)
	if err != nil {
		return nil, nil, fmt.Errorf("share not found")
	}

	if time.Now().After(share.ExpiresAt) {
		return nil, nil, fmt.Errorf("share not found")
	}

	_ = s.repo.IncrementAccessCount(ctx, share.ID)
	share.AccessCount++

	s.eventBus.Publish("share.accessed", map[string]any{
		"id":          share.ID,
		"accessCount": share.AccessCount,
	})

	var content any
	switch share.Type {
	case "clipboard":
		entry, err := s.clipboardRepo.GetByID(ctx, share.SourceID)
		if err != nil {
			return share, nil, fmt.Errorf("share not found")
		}
		content = map[string]any{
			"type": "clipboard",
			"text": entry.Text,
		}
	case "file":
		transfer, err := s.transferRepo.GetByID(ctx, share.SourceID)
		if err != nil {
			return share, nil, fmt.Errorf("share not found")
		}

		content = map[string]any{
			"type":        "file",
			"filename":    transfer.Filename,
			"fileSize":    transfer.FileSize,
			"storagePath": transfer.StoragePath,
		}
	}
	return share, content, nil
}

func (s *ShareService) Delete(ctx context.Context, id string) error {
	return s.repo.Delete(ctx, id)
}

func calcShareExpiry(expiresIn string) (time.Time, error) {
	now := time.Now().UTC()
	switch expiresIn {
	case "1h":
		return now.Add(1 * time.Hour), nil
	case "6h":
		return now.Add(6 * time.Hour), nil
	case "24h":
		return now.Add(24 * time.Hour), nil
	case "7d":
		return now.Add(7 * 24 * time.Hour), nil
	case "30d":
		return now.Add(30 * 24 * time.Hour), nil
	default:
		return time.Time{}, fmt.Errorf("invalid expiresIn: %s (use 1h, 6h, 24h, 7d, 30d)", expiresIn)
	}
}
