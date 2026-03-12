package middleware

import (
	"log/slog"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"tailscale.com/client/local"
)

func RequestLogger(log *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()

		requestID := uuid.NewString()
		c.Set("request_id", requestID)

		ip := c.GetHeader("X-Real-IP")
		if ip == "" {
			ip = c.ClientIP()
		}
		c.Set("ip", ip)
		c.Header("X-Request-ID", requestID)

		c.Next()

		log.Info("http request",
			"request_id", requestID,
			"method", c.Request.Method,
			"path", c.Request.URL.Path,
			"status", c.Writer.Status(),
			"latency_ms", time.Since(start).Milliseconds(),
			"ip", ip,
		)
	}
}

func TailscaleAuthMiddleware() gin.HandlerFunc {
	tsClient := &local.Client{}

	return func(c *gin.Context) {
		ip, exists := c.Get("ip")
		if !exists {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "missing client IP"}})
			return
		}

		ipString, ok := ip.(string)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "invalid client IP"}})
			return
		}

		who, err := tsClient.WhoIs(c.Request.Context(), ipString)
		if err == local.ErrPeerNotFound {
			slog.Error("peer not found in the network")
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "peer not found in the network"}})
			return
		}
		if err != nil {
			slog.Error("whois lookup failed", "err", err)
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "UNAUTHORIZED", "message": "auth failed"}})
			return
		}

		c.Set("caller_node_name", who.Node.ComputedName)
		if len(who.Node.Addresses) > 0 {
			c.Set("caller_tailscale_ip", who.Node.Addresses[0].Addr().String())
		}
		slog.Info("caller_device_id resolved", "device_id", who.Node.StableID)
		c.Set("caller_tailscale_id", string(who.Node.StableID))
		c.Next()
	}
}

func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization, Cache-Control")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
