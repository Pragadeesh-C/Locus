package service

import (
	"context"
	"fmt"
	"io"
	"time"

	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/Pragadeesh-C/locus/internal/storage"
	"github.com/google/uuid"
)

type DropZoneService struct {
	repo     *repository.DropZoneRepo
	storage  *storage.FileStorage
	eventBus *events.EventBus
}

func NewDropZoneService(repo *repository.DropZoneRepo, storage *storage.FileStorage, eventBus *events.EventBus) *DropZoneService {
	return &DropZoneService{repo: repo, storage: storage, eventBus: eventBus}
}

func (s *DropZoneService) Upload(ctx context.Context, filename, mimeType, uploadedBy string, fileSize int64, file io.Reader) (*model.DropZoneFile, error) {
	id := uuid.NewString()

	storagePath, err := s.storage.Save("dropzone", id, filename, file)
	if err != nil {
		return nil, fmt.Errorf("saving file: %w", err)
	}

	dzFile := &model.DropZoneFile{
		ID:          id,
		Filename:    filename,
		FileSize:    fileSize,
		UploadedBy:  uploadedBy,
		UploadedAt:  time.Now(),
		MimeType:    mimeType,
		StoragePath: storagePath,
	}

	if err := s.repo.Create(ctx, dzFile); err != nil {
		_ = s.storage.Delete(storagePath)
		return nil, err
	}

	s.eventBus.Publish("dropzone.upload", map[string]any{
		"id":          dzFile.ID,
		"filename":    dzFile.Filename,
		"fileSize":    dzFile.FileSize,
		"mimeType":    dzFile.MimeType,
		"storagePath": dzFile.StoragePath,
		"uploadedBy":  dzFile.UploadedBy,
	})

	return dzFile, nil
}

func (s *DropZoneService) GetAll(ctx context.Context) ([]model.DropZoneFile, error) {
	return s.repo.GetAll(ctx)
}
func (s *DropZoneService) GetByID(ctx context.Context, id string) (*model.DropZoneFile, error) {
	return s.repo.GetByID(ctx, id)
}
func (s *DropZoneService) Delete(ctx context.Context, id string) error {
	file, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if file.StoragePath != "" {
		_ = s.storage.Delete(file.StoragePath)
	}
	return s.repo.Delete(ctx, id)
}
