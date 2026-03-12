package service

import (
	"context"
	"encoding/json"
	"log/slog"
	"strings"
	"time"

	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/Pragadeesh-C/locus/internal/storage"
	"github.com/google/uuid"
)

type MediaService struct {
	repo     *repository.MediaRepo
	storage  *storage.FileStorage
	eventBus *events.EventBus
}

func NewMediaService(repo *repository.MediaRepo, storage *storage.FileStorage, eventBus *events.EventBus) *MediaService {
	return &MediaService{repo: repo, storage: storage, eventBus: eventBus}
}

func (s *MediaService) StartListener() {
	ch := s.eventBus.Subscribe()

	go func() {
		for event := range ch {
			if event.Name != "dropzone.upload" {
				continue
			}

			var dzFile map[string]any
			if err := json.Unmarshal(event.Data, &dzFile); err != nil {
				continue
			}

			mimeType, ok := dzFile["mimeType"].(string)
			if !ok {
				slog.Error("failed to convert to string", "key", "mimeType")
			}
			fileName, ok := dzFile["filename"].(string)
			if !ok {
				slog.Error("failed to convert to string", "key", "filename")
			}
			fileSizeFloat, ok := dzFile["fileSize"].(float64)
			if !ok {
				slog.Error("failed to convert to int64", "key", "fileSize")
			}
			fileSize := int64(fileSizeFloat)
			storagePath, ok := dzFile["storagePath"].(string)
			if !ok {
				slog.Error("failed to convert to string", "key", "storagePath")
			}

			if !isMediaMimeType(mimeType) {
				continue
			}

			m := &model.MediaFile{
				ID:            uuid.NewString(),
				Filename:      fileName,
				FileSize:      fileSize,
				SourceStorage: "Hub Storage",
				MimeType:      mimeType,
				StoragePath:   storagePath,
				CreatedAt:     time.Now(),
			}

			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			if err := s.repo.Create(ctx, m); err != nil {
				slog.Error("failed to index media from dropzone", "file", fileName, "err", err)
			}
			cancel()
		}
	}()
}

func isMediaMimeType(mime string) bool {
	return strings.HasPrefix(mime, "video/") ||
		strings.HasPrefix(mime, "audio/") ||
		strings.HasPrefix(mime, "image/")
}

func (s *MediaService) GetAll(ctx context.Context) ([]model.MediaFile, error) {
	files, err := s.repo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	for i := range files {
		s.hydrateURLs(&files[i])
	}
	return files, nil
}

func (s *MediaService) GetByID(ctx context.Context, id string) (*model.MediaFile, error) {
	m, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	s.hydrateURLs(m)
	return m, nil
}

func (s *MediaService) Delete(ctx context.Context, id string) error {
	m, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if m.StoragePath != "" {
		_ = s.storage.Delete(m.StoragePath)
	}
	if m.ThumbnailPath != nil && *m.ThumbnailPath != "" {
		_ = s.storage.Delete(*m.ThumbnailPath)
	}
	return s.repo.Delete(ctx, id)
}

func (s *MediaService) hydrateURLs(m *model.MediaFile) {
	m.URL = "/api/v1/media/" + m.ID + "/stream"
	if m.ThumbnailPath != nil && *m.ThumbnailPath != "" {
		thumb := "/api/v1/media/" + m.ID + "/thumbnail"
		m.ThumbnailURL = &thumb
	}
}
