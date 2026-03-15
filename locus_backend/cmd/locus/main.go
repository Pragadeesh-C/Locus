package main

import (
	"log/slog"
	"os"

	"github.com/Pragadeesh-C/locus/internal/config"
	"github.com/Pragadeesh-C/locus/internal/database"
	"github.com/Pragadeesh-C/locus/internal/logger"
	"github.com/Pragadeesh-C/locus/internal/server"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Overload(".env")

	cfg, err := config.Load()
	if err != nil {
		os.Stderr.WriteString("failed to load config: " + err.Error() + "\n")
		os.Exit(1)
	}

	log := logger.New(cfg.Server.GinMode)
	slog.SetDefault(log)

	pool, err := database.NewPool(cfg.Database.URL)
	if err != nil {
		log.Error("failed to connect to database", "err", err)
		os.Exit(1)
	}
	defer pool.Close()

	if err := database.RunMigrations(cfg.Database.URL, pool); err != nil {
		log.Error("failed to run migrations", "err", err)
		os.Exit(1)
	}

	srv := server.NewServer(cfg, log, pool)

	if err := srv.Start(); err != nil {
		log.Error("server exited with error", "err", err)
		os.Exit(1)
	}
}
