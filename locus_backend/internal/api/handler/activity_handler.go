package handler

import (
	"log/slog"
	"net/http"
	"strconv"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type ActivityHandler struct {
	service *service.ActivityService
}

func NewActivityHandler(service *service.ActivityService) *ActivityHandler {
	return &ActivityHandler{service: service}
}

func (h *ActivityHandler) ListActivity(c *gin.Context) {
	limit := 50
	if l, err := strconv.Atoi(c.Query("limit")); err == nil && l > 0 {
		limit = l
	}

	events, err := h.service.GetAll(c.Request.Context(), limit)
	if err != nil {
		slog.Error("failed to list activity events", "err", err)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}

	if events == nil {
		events = []model.ActivityEvent{}
	}

	c.JSON(http.StatusOK, gin.H{"events": events})
}
