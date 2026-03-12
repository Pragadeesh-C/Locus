package events

import (
	"fmt"
	"io"
	"log/slog"

	"github.com/gin-gonic/gin"
)

type SSEBroadcaster struct {
	bus *EventBus
}

func NewSSEBroadcaster(bus *EventBus) *SSEBroadcaster {
	return &SSEBroadcaster{bus: bus}
}

func (s *SSEBroadcaster) HandleSSE(c *gin.Context) {
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("Access-Control-Allow-Origin", "*")
	c.Header("X-Accel-Buffering", "no")

	ch := s.bus.Subscribe()
	defer s.bus.Unsubscribe(ch)

	first := true
	c.Stream(func(w io.Writer) bool {
		if first {
			first = false
			fmt.Fprintf(w, ": connected\n\n")
			c.Writer.Flush()
			return true
		}

		select {
		case event, ok := <-ch:
			if !ok {
				return false
			}
			fmt.Fprintf(w, "event: %s\ndata: %s\n\n", event.Name, string(event.Data))
			c.Writer.Flush()
			return true
		case <-c.Request.Context().Done():
			slog.Info("sse client disconnected")
			return false
		}
	})
}
