package events

import (
	"encoding/json"
	"log/slog"
	"sync"
)

type Event struct {
	Name string          `json:"event"`
	Data json.RawMessage `json:"data"`
}

type EventBus struct {
	mu          sync.RWMutex
	subscribers map[chan Event]struct{}
}

func NewEventBus() *EventBus {
	return &EventBus{
		subscribers: make(map[chan Event]struct{}),
	}
}

func (b *EventBus) Subscribe() chan Event {
	ch := make(chan Event, 64)
	b.mu.Lock()
	b.subscribers[ch] = struct{}{}
	b.mu.Unlock()
	return ch
}

func (b *EventBus) Unsubscribe(ch chan Event) {
	b.mu.Lock()
	delete(b.subscribers, ch)
	close(ch)
	b.mu.Unlock()
}

func (b *EventBus) Publish(name string, data any) {
	raw, err := json.Marshal(data)
	if err != nil {
		slog.Error("Publish failed", "error", "marshalling data into JSON")
		return
	}
	event := Event{Name: name, Data: raw}

	b.mu.RLock()
	defer b.mu.RUnlock()

	for ch := range b.subscribers {
		select {
		case ch <- event:
		default:
			// drop event if subscriber is slow
		}
	}
}
