package handler

import (
	"log/slog"
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type DropZoneHandler struct {
	service *service.DropZoneService
}

func NewDropZoneHandler(service *service.DropZoneService) *DropZoneHandler {
	return &DropZoneHandler{service: service}
}

// GET /dropzone
func (h *DropZoneHandler) ListFiles(c *gin.Context) {
	files, err := h.service.GetAll(c.Request.Context())
	if err != nil {
		slog.Error("failed to list dropzone files", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if files == nil {
		files = []model.DropZoneFile{}
	}

	c.JSON(http.StatusOK, gin.H{"files": files})
}

// POST /dropzone (multipart/form-data)
func (h *DropZoneHandler) UploadFile(c *gin.Context) {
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

	mimeType := fileHeader.Header.Get("Content-Type")
	if mimeType == "" {
		mimeType = "application/octet-stream"
	}

	uploadedBy, _ := c.Get("caller_tailscale_id")
	deviceID, _ := uploadedBy.(string)

	dzFile, err := h.service.Upload(c.Request.Context(), fileHeader.Filename, mimeType, deviceID, fileHeader.Size, file)
	if err != nil {
		slog.Error("failed to upload dropzone file", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	c.JSON(http.StatusCreated, dzFile)
}

// GET /dropzone/:id/download
func (h *DropZoneHandler) DownloadFile(c *gin.Context) {
	id := c.Param("id")

	dzFile, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not found")
		return
	}

	if dzFile.StoragePath == "" {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not available")
		return
	}

	c.FileAttachment(dzFile.StoragePath, dzFile.Filename)
}

// DELETE /dropzone/:id
func (h *DropZoneHandler) DeleteFile(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not found")
		return
	}

	c.Status(http.StatusNoContent)
}
