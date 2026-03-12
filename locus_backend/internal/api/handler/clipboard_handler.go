package handler

import (
	"log/slog"
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type ClipboardHandler struct {
	service *service.ClipboardService
}

func NewClipboardHandler(service *service.ClipboardService) *ClipboardHandler {
	return &ClipboardHandler{service: service}
}

// GET /clipboard
func (h *ClipboardHandler) ListEntries(c *gin.Context) {
	visibility := c.Query("visibility")
	scope := c.Query("scope")

	callerTsID, _ := c.Get("caller_tailscale_id")
	deviceTailscaleID, _ := callerTsID.(string)

	entries, err := h.service.GetAll(c.Request.Context(), visibility, deviceTailscaleID, scope)
	if err != nil {
		slog.Error("failed to list clipboard entries", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if entries == nil {
		entries = []model.ClipboardEntry{}
	}

	c.JSON(http.StatusOK, gin.H{"entries": entries})
}

// POST /clipboard
func (h *ClipboardHandler) CreateEntry(c *gin.Context) {
	var req service.CreateClipboardRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		ErrorResponse(c, http.StatusBadRequest, "BAD_REQUEST", "invalid request body")
		return
	}

	// Get the caller's device ID from context (set by middleware)
	sourceDevice, _ := c.Get("caller_tailscale_id")
	deviceID, _ := sourceDevice.(string)

	entry, err := h.service.Create(c.Request.Context(), req, deviceID)
	if err != nil {
		slog.Error("failed to create clipboard entry", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	c.JSON(http.StatusCreated, entry)
}

// DELETE /clipboard/:id
func (h *ClipboardHandler) DeleteEntry(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "clipboard entry not found")
		return
	}

	c.Status(http.StatusNoContent)
}

// POST /clipboard/:id/resend
func (h *ClipboardHandler) ResendEntry(c *gin.Context) {
	id := c.Param("id")

	if err := h.service.Resend(c.Request.Context(), id); err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "clipboard entry not found")
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "pending"})
}
