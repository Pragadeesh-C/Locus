package handler

import (
	"log/slog"
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type MediaHandler struct {
	service *service.MediaService
}

func NewMediaHandler(service *service.MediaService) *MediaHandler {
	return &MediaHandler{service: service}
}

func (h *MediaHandler) ListFiles(c *gin.Context) {
	files, err := h.service.GetAll(c.Request.Context())
	if err != nil {
		slog.Error("failed to list media files", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if files == nil {
		files = []model.MediaFile{}
	}

	c.JSON(http.StatusOK, gin.H{"files": files})
}

func (h *MediaHandler) StreamFile(c *gin.Context) {
	id := c.Param("id")

	m, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "media not found")
		return
	}

	if m.StoragePath == "" {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "file not available")
		return
	}

	c.Header("Content-Type", m.MimeType)
	c.Header("Accept-Ranges", "bytes")
	c.File(m.StoragePath)
}

func (h *MediaHandler) GetThumbnail(c *gin.Context) {
	id := c.Param("id")

	m, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "media not found")
		return
	}

	if m.ThumbnailPath == nil || *m.ThumbnailPath == "" {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "thumbnail not available")
		return
	}

	c.Header("Content-Type", "image/jpeg")
	c.File(*m.ThumbnailPath)
}

func (h *MediaHandler) DeleteFile(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "media not found")
		return
	}

	c.Status(http.StatusNoContent)
}
