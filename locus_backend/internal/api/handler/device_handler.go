package handler

import (
	"log/slog"
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/gin-gonic/gin"
)

type DeviceHandler struct {
	service *service.DeviceService
}

func NewDeviceHandler(service *service.DeviceService) *DeviceHandler {
	return &DeviceHandler{service: service}
}

// GET /devices
func (h *DeviceHandler) ListDevices(c *gin.Context) {
	callerIP, _ := c.Get("caller_tailscale_ip")
	ip, _ := callerIP.(string)

	devices, err := h.service.GetAll(c.Request.Context(), ip)
	if err != nil {
		slog.Error("failed to list devices", "err", err, "callerIP", ip)
		ErrorResponse(c, http.StatusInternalServerError, "INTERNAL_ERROR", "an internal error occurred")
		return
	}
	c.JSON(http.StatusOK, gin.H{"devices": devices})
}

// GET /devices/me
func (h *DeviceHandler) GetCurrentDevice(c *gin.Context) {
	callerIP, _ := c.Get("caller_tailscale_ip")
	ip, _ := callerIP.(string)

	device, err := h.service.GetCurrentDevice(c.Request.Context(), ip)
	if err != nil {
		ErrorResponse(c, http.StatusNotFound, "NOT_FOUND", "current device not found")
		return
	}
	c.JSON(http.StatusOK, device)
}
