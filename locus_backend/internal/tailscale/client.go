package tailscale

import (
	"context"
	"fmt"
	"time"

	"tailscale.com/client/local"
)

type Client struct {
	lc *local.Client
}

type TailscaleDevice struct {
	ID        string   `json:"id"`
	Name      string   `json:"name"`
	Hostname  string   `json:"hostname"`
	OS        string   `json:"os"`
	Addresses []string `json:"addresses"`
	LastSeen  string   `json:"lastSeen"`
	Online    bool     `json:"online"`
	IsSelf    bool     `json:"isSelf"`
}

func NewClient() *Client {
	return &Client{lc: &local.Client{}}
}

// GetDevices returns all peers (+ self) from the local tailscaled daemon.
func (c *Client) GetDevices(ctx context.Context) ([]TailscaleDevice, error) {
	status, err := c.lc.Status(ctx)
	if err != nil {
		return nil, fmt.Errorf("tailscale local status: %w", err)
	}

	var devices []TailscaleDevice

	// Add self -- always online since we're talking to the local daemon
	if status.Self != nil {
		self := status.Self
		addrs := make([]string, 0, len(self.TailscaleIPs))
		for _, ip := range self.TailscaleIPs {
			addrs = append(addrs, ip.String())
		}
		devices = append(devices, TailscaleDevice{
			ID:        string(self.ID),
			Name:      self.DNSName,
			Hostname:  self.HostName,
			OS:        self.OS,
			Addresses: addrs,
			LastSeen:  time.Now().UTC().Format(time.RFC3339),
			Online:    true,
			IsSelf:    true,
		})
	}

	// Add peers
	for _, peer := range status.Peer {
		addrs := make([]string, 0, len(peer.TailscaleIPs))
		for _, ip := range peer.TailscaleIPs {
			addrs = append(addrs, ip.String())
		}
		lastSeen := ""
		if !peer.LastSeen.IsZero() {
			lastSeen = peer.LastSeen.UTC().Format(time.RFC3339)
		}
		devices = append(devices, TailscaleDevice{
			ID:        string(peer.ID),
			Name:      peer.DNSName,
			Hostname:  peer.HostName,
			OS:        peer.OS,
			Addresses: addrs,
			LastSeen:  lastSeen,
			Online:    peer.Online,
		})
	}

	return devices, nil
}
