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

type TransferService struct {
	repo     *repository.TransferRepo
	eventBus *events.EventBus
	storage  *storage.FileStorage
}

func NewTransferService(repo *repository.TransferRepo, eventBus *events.EventBus, storage *storage.FileStorage) *TransferService {
	return &TransferService{repo: repo, eventBus: eventBus, storage: storage}
}

type CreateTransferRequest struct {
	Filename      string   `json:"filename"`
	FileSize      int64    `json:"fileSize"`
	TargetDevices []string `json:"targetDevices"`
	Visibility    string   `json:"visibility"`
}

func (s *TransferService) Create(ctx context.Context, req CreateTransferRequest, sourceDevice string, file io.Reader) (*model.FileTransfer, error) {
	id := uuid.NewString()

	storagePath, err := s.storage.Save("transfers", id, req.Filename, file)
	if err != nil {
		return nil, fmt.Errorf("saving file: %w", err)
	}

	transfer := &model.FileTransfer{
		ID:            id,
		Filename:      req.Filename,
		FileSize:      req.FileSize,
		SourceDevice:  sourceDevice,
		TargetDevices: req.TargetDevices,
		Visibility:    req.Visibility,
		Status:        "completed",
		Progress:      100,
		StoragePath:   storagePath,
		CreatedAt:     time.Now(),
	}

	if err := s.repo.Create(ctx, transfer); err != nil {
		return nil, err
	}

	s.eventBus.Publish("transfer.new", transfer)

	return transfer, nil
}

func (s *TransferService) GetAll(ctx context.Context, visibility, deviceTailscaleID, scope string) ([]model.FileTransfer, error) {
	return s.repo.GetAll(ctx, visibility, deviceTailscaleID, scope)
}

func (s *TransferService) GetByID(ctx context.Context, id string) (*model.FileTransfer, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *TransferService) Delete(ctx context.Context, id string) error {
	transfer, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if transfer.StoragePath != "" {
		_ = s.storage.Delete(transfer.StoragePath)
	}

	return s.repo.Delete(ctx, id)
}

func (s *TransferService) UpdateProgress(ctx context.Context, id string, progress int) error {
	if err := s.repo.UpdateProgress(ctx, id, progress); err != nil {
		return err
	}

	status := "in_progress"
	if progress >= 100 {
		status = "completed"
	}

	if err := s.repo.UpdateStatus(ctx, id, status); err != nil {
		return err
	}

	s.eventBus.Publish("transfer.progress", map[string]any{
		"id":       id,
		"progress": progress,
		"status":   status,
	})

	return nil
}
