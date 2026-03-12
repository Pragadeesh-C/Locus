package service

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/Pragadeesh-C/locus/internal/tailscale"
)

type DeviceService struct {
	repo     *repository.DeviceRepo
	tsClient *tailscale.Client
}

func NewDeviceService(repo *repository.DeviceRepo, tsClient *tailscale.Client) *DeviceService {
	return &DeviceService{repo: repo, tsClient: tsClient}
}

// SyncAndGetDevices fetches devices from Tailscale, upserts them into the DB,
// and returns the full list with live status included.
func (s *DeviceService) SyncAndGetDevices(ctx context.Context) ([]model.Device, error) {
	tsDevices, err := s.tsClient.GetDevices(ctx)
	if err != nil {
		return nil, fmt.Errorf("fetching tailscale devices: %w", err)
	}

	devices := make([]model.Device, 0, len(tsDevices))

	for _, tsd := range tsDevices {
		ip := ""
		if len(tsd.Addresses) > 0 {
			ip = tsd.Addresses[0]
		}

		var lastSeen *time.Time
		if tsd.LastSeen != "" {
			t, err := time.Parse(time.RFC3339, tsd.LastSeen)
			if err == nil {
				lastSeen = &t
			}
		}

		status := "offline"
		if tsd.Online {
			status = "online"
		}

		name := cleanDNSName(tsd.Name)
		if name == "" || name == "localhost" {
			name = tsd.Hostname
		}

		device := model.Device{
			TailscaleID: tsd.ID,
			Name:        name,
			Type:        inferDeviceType(tsd.OS),
			OS:          tsd.OS,
			TailscaleIP: ip,
			Status:      status,
			LastSeen:    lastSeen,
			CreatedAt:   time.Now(),
			IsCurrent:   tsd.IsSelf,
		}

		if err := s.repo.Upsert(ctx, &device); err != nil {
			slog.Error("failed to upsert device", "id", tsd.ID, "err", err)
		}

		devices = append(devices, device)
	}
	return devices, nil
}

// GetAll returns all devices with live status and isCurrent already set.
func (s *DeviceService) GetAll(ctx context.Context, callerIP string) ([]model.Device, error) {
	devices, err := s.SyncAndGetDevices(ctx)
	if err != nil {
		return nil, err
	}

	for i := range devices {
		devices[i].IsCurrent = devices[i].TailscaleIP == callerIP
	}

	return devices, nil
}

// GetCurrentDevice returns the device matching the caller.
func (s *DeviceService) GetCurrentDevice(ctx context.Context, callerIP string) (*model.Device, error) {
	devices, err := s.GetAll(ctx, callerIP)
	if err != nil {
		return nil, err
	}

	for _, d := range devices {
		if d.IsCurrent {
			return &d, nil
		}
	}

	return nil, fmt.Errorf("current device not found for IP %s", callerIP)
}

// cleanDNSName extracts the short hostname from a Tailscale DNSName.
// e.g. "pragadeeshs-macbook-pro.tail1234.ts.net." → "pragadeeshs-macbook-pro"
func cleanDNSName(dnsName string) string {
	name := strings.TrimSuffix(dnsName, ".")
	if idx := strings.Index(name, "."); idx > 0 {
		name = name[:idx]
	}
	return name
}

func inferDeviceType(os string) string {
	lower := strings.ToLower(os)
	switch {
	case strings.Contains(lower, "macos"), strings.Contains(lower, "windows"):
		return "laptop"
	case strings.Contains(lower, "android"):
		return "phone"
	case strings.Contains(lower, "ios"):
		return "phone"
	case strings.Contains(lower, "linux"):
		return "server"
	default:
		return "laptop"
	}
}
