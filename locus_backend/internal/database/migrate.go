package database

import (
	"context"
	"errors"
	"log/slog"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/jackc/pgx/v5/pgxpool"
)

// fixDirtyState checks for and clears any dirty migration state directly via SQL.
// This must happen before migrate.New(), which itself fails on dirty state.
func fixDirtyState(pool *pgxpool.Pool) {
	ctx := context.Background()

	var dirty bool
	var version int
	err := pool.QueryRow(ctx,
		"SELECT version, dirty FROM schema_migrations LIMIT 1",
	).Scan(&version, &dirty)

	if err != nil {
		// Table might not exist yet (first run) — that's fine
		return
	}

	if dirty {
		slog.Warn("migrations: dirty state detected, clearing", "version", version)
		_, _ = pool.Exec(ctx, "UPDATE schema_migrations SET dirty = false")
	}
}

func RunMigrations(dbURL string, pool *pgxpool.Pool) error {
	// Fix dirty state before migrate.New() touches the DB
	fixDirtyState(pool)

	m, err := migrate.New("file://migrations/migrations", dbURL)
	if err != nil {
		return err
	}
	defer m.Close()

	if err := m.Up(); err != nil {
		if errors.Is(err, migrate.ErrNoChange) {
			slog.Info("migrations: no new migrations to apply")
			return nil
		}
		return err
	}

	slog.Info("migrations: applied successfully")
	return nil
}
