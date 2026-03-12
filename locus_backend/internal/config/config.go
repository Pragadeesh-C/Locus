package config

import (
	"errors"
	"os"
	"sync"
)

var (
	cfg  *Config
	once sync.Once
)

type Config struct {
	Server    Server
	Tailscale Tailscale
	Database  Database
	Storage   Storage
}

type Server struct {
	Port          string
	GinMode       string
	PublicBaseURL string
}

type Tailscale struct {
	TailnetID   string
	AccessToken string
}

type Database struct {
	URL string
}

type Storage struct {
	BasePath string
}

func Get() *Config {
	return cfg
}

func Load() (*Config, error) {
	var loadCfgErr error
	once.Do(func() {
		cfg = &Config{
			Server: Server{
				Port:          envOrDefault("SERVER_PORT", "8080"),
				GinMode:       envOrDefault("SERVER_GIN_MODE", "debug"),
				PublicBaseURL: envOrDefault("PUBLIC_BASE_URL", ""),
			},
			Database: Database{
				URL: os.Getenv("DATABASE_URL"),
			},
			Storage: Storage{
				BasePath: envOrDefault("STORAGE_PATH", "./data"),
			},
			Tailscale: Tailscale{
				TailnetID:   os.Getenv("TAILSCALE_TAILNET_ID"),
				AccessToken: os.Getenv("TAILSCALE_ACCESS_TOKEN"),
			},
		}

		if cfg.Tailscale.TailnetID == "" {
			loadCfgErr = errors.New("TAILSCALE_TAILNET_ID is required")
			return
		}
		if cfg.Tailscale.AccessToken == "" {
			loadCfgErr = errors.New("TAILSCALE_ACCESS_TOKEN is required")
			return
		}

		if cfg.Database.URL == "" {
			loadCfgErr = errors.New("DATABASE_URL is required")
			return
		}
	})

	return cfg, loadCfgErr
}

func envOrDefault(env, defaultValue string) string {
	if v := os.Getenv(env); v != "" {
		return v
	}
	return defaultValue
}
