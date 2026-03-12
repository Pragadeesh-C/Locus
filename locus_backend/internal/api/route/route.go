package route

import (
	"net/http"

	"github.com/Pragadeesh-C/locus/internal/api/handler"
	"github.com/Pragadeesh-C/locus/internal/api/middleware"
	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/gin-gonic/gin"
)

type Handlers struct {
	Device    *handler.DeviceHandler
	Clipboard *handler.ClipboardHandler
	Activity  *handler.ActivityHandler
	Transfers *handler.TransferHandler
	DropZone  *handler.DropZoneHandler
	Media     *handler.MediaHandler
	Shares    *handler.ShareHandler
	SSE       *events.SSEBroadcaster
}

func RegisterRoutes(r *gin.Engine, h *Handlers) {
	public := r.Group("/api/v1")
	{
		public.GET("/health", healthCheck)
		public.GET("/public/:shareId", h.Shares.AccessShare)
	}

	private := r.Group("/api/v1")
	private.Use(middleware.TailscaleAuthMiddleware())
	{
		// Devices
		private.GET("/devices", h.Device.ListDevices)
		private.GET("/devices/me", h.Device.GetCurrentDevice)

		// Clipboard
		private.GET("/clipboard", h.Clipboard.ListEntries)
		private.POST("/clipboard", h.Clipboard.CreateEntry)
		private.DELETE("/clipboard/:id", h.Clipboard.DeleteEntry)
		private.POST("/clipboard/:id/resend", h.Clipboard.ResendEntry)

		// Transfers
		private.GET("/transfers", h.Transfers.ListTransfers)
		private.POST("/transfers", h.Transfers.CreateTransfer)
		private.GET("/transfers/:id", h.Transfers.GetTransfer)
		private.DELETE("/transfers/:id", h.Transfers.DeleteTransfer)
		private.PATCH("/transfers/:id/progress", h.Transfers.UpdateProgress)
		private.GET("/transfers/:id/download", h.Transfers.DownloadFile)

		// Drop Zone
		private.GET("/dropzone", h.DropZone.ListFiles)
		private.POST("/dropzone", h.DropZone.UploadFile)
		private.GET("/dropzone/:id/download", h.DropZone.DownloadFile)
		private.DELETE("/dropzone/:id", h.DropZone.DeleteFile)

		// Media
		private.GET("/media", h.Media.ListFiles)
		private.GET("/media/:id/stream", h.Media.StreamFile)
		private.GET("/media/:id/thumbnail", h.Media.GetThumbnail)
		private.DELETE("/media/:id", h.Media.DeleteFile)

		// Shares
		private.GET("/shares", h.Shares.ListShares)
		private.POST("/shares", h.Shares.CreateShare)
		private.DELETE("/shares/:id", h.Shares.DeleteShare)

		// Activity
		private.GET("/activity", h.Activity.ListActivity)

		// SSE
		private.GET("/events", h.SSE.HandleSSE)
	}
}

func healthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status": "ok",
	})
}
