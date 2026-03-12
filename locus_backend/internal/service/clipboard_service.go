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

type ClipboardService struct {
	repo     *repository.ClipboardRepo
	eventBus *events.EventBus
}

func NewClipboardService(repo *repository.ClipboardRepo, eventBus *events.EventBus) *ClipboardService {
	return &ClipboardService{repo: repo, eventBus: eventBus}
}

type CreateClipboardRequest struct {
	Text          string   `json:"text"`
	TargetDevices []string `json:"targetDevices"`
	Visibility    string   `json:"visibility"`
	TTL           string   `json:"ttl"`
}

func (s *ClipboardService) Create(ctx context.Context, req CreateClipboardRequest, sourceDevice string) (*model.ClipboardEntry, error) {
	expiresAt, err := calcExpiry(req.TTL)
	if err != nil {
		return nil, err
	}

	entry := &model.ClipboardEntry{
		ID:            uuid.NewString(),
		Text:          req.Text,
		SourceDevice:  sourceDevice,
		TargetDevices: req.TargetDevices,
		Visibility:    req.Visibility,
		Status:        "pending",
		TTL:           req.TTL,
		CreatedAt:     time.Now(),
		ExpiresAt:     expiresAt,
	}

	if err := s.repo.Create(ctx, entry); err != nil {
		return nil, err
	}

	// Mark as delivered immediately
	_ = s.repo.UpdateStatus(ctx, entry.ID, "delivered")
	entry.Status = "delivered"

	// Publish event
	s.eventBus.Publish("clipboard.new", entry)

	return entry, nil
}

func (s *ClipboardService) GetAll(ctx context.Context, visibility, deviceTailscaleID, scope string) ([]model.ClipboardEntry, error) {
	return s.repo.GetAll(ctx, visibility, deviceTailscaleID, scope)
}

func (s *ClipboardService) Delete(ctx context.Context, id string) error {
	return s.repo.Delete(ctx, id)
}

func (s *ClipboardService) Resend(ctx context.Context, id string) error {
	entry, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if err := s.repo.UpdateStatus(ctx, id, "pending"); err != nil {
		return err
	}

	// Re-deliver
	_ = s.repo.UpdateStatus(ctx, id, "delivered")
	s.eventBus.Publish("clipboard.new", entry)

	return nil
}

func calcExpiry(ttl string) (time.Time, error) {
	now := time.Now()
	switch ttl {
	case "5m":
		return now.Add(5 * time.Minute), nil
	case "15m":
		return now.Add(15 * time.Minute), nil
	case "1h":
		return now.Add(1 * time.Hour), nil
	case "6h":
		return now.Add(6 * time.Hour), nil
	case "24h":
		return now.Add(24 * time.Hour), nil
	case "7d":
		return now.Add(7 * 24 * time.Hour), nil
	case "never":
		return now.Add(100 * 365 * 24 * time.Hour), nil
	default:
		return time.Time{}, fmt.Errorf("invalid TTL: %s", ttl)

	}
}
