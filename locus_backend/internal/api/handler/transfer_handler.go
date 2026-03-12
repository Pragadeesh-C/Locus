package handler

import (
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type TransferHandler struct {
	service *service.TransferService
}

func NewTransferHandler(service *service.TransferService) *TransferHandler {
	return &TransferHandler{service: service}
}

// GET /transfers
func (h *TransferHandler) ListTransfers(c *gin.Context) {
	visibility := c.Query("visibility")
	scope := c.Query("scope")

	callerTsID, _ := c.Get("caller_tailscale_id")
	deviceTailscaleID, _ := callerTsID.(string)

	transfers, err := h.service.GetAll(c.Request.Context(), visibility, deviceTailscaleID, scope)
	if err != nil {
		slog.Error("failed to list transfers", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if transfers == nil {
		transfers = []model.FileTransfer{}
	}

	c.JSON(http.StatusOK, gin.H{"transfers": transfers})
}

// POST /transfers
func (h *TransferHandler) CreateTransfer(c *gin.Context) {
	fileHeader, err := c.FormFile("file")
	if err != nil {
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "file is required")
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to open uploaded file")
		return
	}
	defer file.Close()

	var targetDevices []string
	if raw := c.PostForm("targetDevices"); raw != "" {
		if err := json.Unmarshal([]byte(raw), &targetDevices); err != nil {
			ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "invalid targetDevices format")
			return
		}
	}

	visibility := c.DefaultPostForm("visibility", "private")

	sourceDevice, _ := c.Get("caller_tailscale_id")
	deviceID, _ := sourceDevice.(string)

	req := service.CreateTransferRequest{
		Filename:      fileHeader.Filename,
		FileSize:      fileHeader.Size,
		TargetDevices: targetDevices,
		Visibility:    visibility,
	}

	transfer, err := h.service.Create(c.Request.Context(), req, deviceID, file)
	if err != nil {
		slog.Error("failed to create transfer", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	c.JSON(http.StatusCreated, transfer)
}

// GET /transfers/:id
func (h *TransferHandler) GetTransfer(c *gin.Context) {
	id := c.Param("id")

	transfer, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "transfer not found")
		return
	}

	c.JSON(http.StatusOK, transfer)
}

// GET /transfers/:id/download
func (h *TransferHandler) DownloadFile(c *gin.Context) {
	id := c.Param("id")

	transfer, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "transfer not found")
		return
	}

	if transfer.StoragePath == "" {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not available")
		return
	}

	c.FileAttachment(transfer.StoragePath, transfer.Filename)
}

// DELETE /transfers/:id
func (h *TransferHandler) DeleteTransfer(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "transfer not found")
		return
	}

	c.Status(http.StatusNoContent)
}

// PATCH /transfers/:id/progress
func (h *TransferHandler) UpdateProgress(c *gin.Context) {
	id := c.Param("id")

	var req struct {
		Progress int `json:"progress"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "invalid request body")
		return
	}

	if req.Progress < 0 || req.Progress > 100 {
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "progress must be between 0 and 100")
		return
	}

	if err := h.service.UpdateProgress(c.Request.Context(), id, req.Progress); err != nil {
		slog.Error("failed to update transfer progress", "id", id, "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	c.JSON(http.StatusOK, gin.H{"progress": req.Progress})
}
