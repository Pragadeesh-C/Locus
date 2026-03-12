package service

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/google/uuid"
)

type ActivityService struct {
	repo     *repository.ActivityRepo
	eventBus *events.EventBus
}

func NewActivityService(repo *repository.ActivityRepo, eventBus *events.EventBus) *ActivityService {
	return &ActivityService{repo: repo, eventBus: eventBus}
}

func (s *ActivityService) GetAll(ctx context.Context, limit int) ([]model.ActivityEvent, error) {
	return s.repo.GetAll(ctx, limit)
}
func (s *ActivityService) StartListener() {
	ch := s.eventBus.Subscribe()

	go func() {
		for event := range ch {
			activity := eventToActivity(event)
			if activity == nil {
				continue
			}
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			if err := s.repo.Create(ctx, activity); err != nil {
				slog.Error("failed to persist activity", "type", activity.Type, "err", err)
			} else {
				s.eventBus.Publish("activity.new", activity)
			}
			cancel()
		}
	}()
}

func eventToActivity(event events.Event) *model.ActivityEvent {

	switch event.Name {
	case "clipboard.new":
		var entry model.ClipboardEntry
		if err := json.Unmarshal(event.Data, &entry); err != nil {
			return nil
		}
		var targetID *string
		if len(entry.TargetDevices) > 0 {
			targetID = &entry.TargetDevices[0]
		}
		label := entry.Text
		if len(label) > 50 {
			label = label[:50] + "..."
		}
		return &model.ActivityEvent{
			ID:         uuid.NewString(),
			Type:       "clipboard_send",
			SourceID:   entry.SourceDevice,
			TargetID:   targetID,
			Label:      "Clipboard → \"" + label + "\"",
			Visibility: &entry.Visibility,
			CreatedAt:  time.Now().UTC(),
		}
	case "transfer.new":
		var t model.FileTransfer
		if err := json.Unmarshal(event.Data, &t); err != nil {
			return nil
		}
		var targetID *string
		if len(t.TargetDevices) > 0 {
			targetID = &t.TargetDevices[0]
		}
		return &model.ActivityEvent{
			ID:         uuid.NewString(),
			Type:       "file_transfer",
			SourceID:   t.SourceDevice,
			TargetID:   targetID,
			Label:      fmt.Sprintf("File transfer → %s", t.Filename),
			Visibility: &t.Visibility,
			CreatedAt:  time.Now().UTC(),
		}

	case "dropzone.upload":
		var data map[string]any
		if err := json.Unmarshal(event.Data, &data); err != nil {
			return nil
		}
		filename, _ := data["filename"].(string)
		uploadedBy, _ := data["uploadedBy"].(string)
		return &model.ActivityEvent{
			ID:        uuid.NewString(),
			Type:      "dropzone_upload",
			SourceID:  uploadedBy,
			Label:     fmt.Sprintf("Drop Zone ← %s", filename),
			CreatedAt: time.Now().UTC(),
		}

	case "share.created":
		var share model.PublicShare
		if err := json.Unmarshal(event.Data, &share); err != nil {
			return nil
		}
		return &model.ActivityEvent{
			ID:        uuid.NewString(),
			Type:      "share_created",
			SourceID:  share.CreatedBy,
			Label:     fmt.Sprintf("Shared publicly → %s", share.Name),
			CreatedAt: time.Now().UTC(),
		}

	case "share.accessed":
		var data map[string]any
		if err := json.Unmarshal(event.Data, &data); err != nil {
			return nil
		}
		shareID, _ := data["id"].(string)
		count, _ := data["accessCount"].(float64)
		return &model.ActivityEvent{
			ID:        uuid.NewString(),
			Type:      "share_accessed",
			SourceID:  shareID,
			Label:     fmt.Sprintf("Public share accessed (%d views)", int(count)),
			CreatedAt: time.Now().UTC(),
		}

	default:
		return nil
	}
}
