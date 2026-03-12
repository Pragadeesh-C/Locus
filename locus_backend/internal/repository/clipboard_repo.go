package repository

import (
	"context"
	"fmt"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ClipboardRepo struct {
	pool *pgxpool.Pool
}

func NewClipboardRepo(pool *pgxpool.Pool) *ClipboardRepo {
	return &ClipboardRepo{pool: pool}
}

func (r *ClipboardRepo) Create(ctx context.Context, entry *model.ClipboardEntry) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	query := `
			  INSERT INTO clipboard_entries (id, text, source_device, visibility, status, ttl, created_at, expires_at, public_url)
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`
	_, err = tx.Exec(ctx, query, entry.ID, entry.Text, entry.SourceDevice, entry.Visibility, entry.Status, entry.TTL, entry.CreatedAt, entry.ExpiresAt, entry.PublicURL)
	if err != nil {
		return err
	}

	// Insert target devices
	for _, deviceID := range entry.TargetDevices {

		_, err := tx.Exec(ctx,
			`INSERT INTO clipboard_targets (entry_id, device_id)
			 VALUES ($1, $2)`,
			entry.ID, deviceID,
		)
		if err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

func (r *ClipboardRepo) GetAll(ctx context.Context, visibility string, deviceTailscaleID, scope string) ([]model.ClipboardEntry, error) {
	argIdx := 1
	args := []any{}

	var query string
	switch scope {
	case "sent":
		query = `
			SELECT ce.* FROM clipboard_entries ce
			WHERE ce.source_device = $1 AND ce.expires_at > now()`
		args = append(args, deviceTailscaleID)
		argIdx++
	case "received":
		query = `
			SELECT ce.* FROM clipboard_entries ce
			JOIN clipboard_targets ct ON ct.entry_id = ce.id
			WHERE ct.device_id = $1 AND ce.expires_at > now()`
		args = append(args, deviceTailscaleID)
		argIdx++
	default:
		query = `
			SELECT DISTINCT ce.* FROM clipboard_entries ce
			LEFT JOIN clipboard_targets ct ON ct.entry_id = ce.id
			WHERE ce.expires_at > now()
			AND (ce.source_device = $1 OR ct.device_id = $1)`
		args = append(args, deviceTailscaleID)
		argIdx++
	}

	if visibility != "" {
		query += ` AND ce.visibility = $` + fmt.Sprintf("%d", argIdx)
		args = append(args, visibility)
		argIdx++
	}

	query += ` ORDER BY ce.created_at DESC`

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var entries []model.ClipboardEntry
	for rows.Next() {
		var e model.ClipboardEntry
		if err := rows.Scan(&e.ID, &e.Text, &e.SourceDevice, &e.Visibility, &e.Status, &e.TTL, &e.CreatedAt, &e.ExpiresAt, &e.PublicURL); err != nil {
			return nil, err
		}
		entries = append(entries, e)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Load target devices for each entry
	for i := range entries {
		targets, err := r.getTargets(ctx, entries[i].ID)
		if err != nil {
			return nil, err
		}
		entries[i].TargetDevices = targets
	}

	return entries, nil
}

func (r *ClipboardRepo) GetByID(ctx context.Context, id string) (*model.ClipboardEntry, error) {
	query := `
			SELECT id, text, source_device, visibility, status, ttl, created_at, expires_at, public_url
			FROM clipboard_entries
			WHERE id = $1`

	var e model.ClipboardEntry
	err := r.pool.QueryRow(ctx, query, id).Scan(&e.ID, &e.Text, &e.SourceDevice, &e.Visibility, &e.Status, &e.TTL, &e.CreatedAt, &e.ExpiresAt, &e.PublicURL)
	if err != nil {
		return nil, err
	}

	targets, err := r.getTargets(ctx, e.ID)
	if err != nil {
		return nil, err
	}
	e.TargetDevices = targets

	return &e, nil
}

func (r *ClipboardRepo) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`DELETE FROM clipboard_entries WHERE id = $1`,
		id,
	)
	return err
}

func (r *ClipboardRepo) UpdateStatus(ctx context.Context, id, status string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE clipboard_entries SET status = $1 WHERE id = $2`,
		status,
		id,
	)
	return err
}

func (r *ClipboardRepo) getTargets(ctx context.Context, entryID string) ([]string, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT device_id FROM clipboard_targets WHERE entry_id = $1`,
		entryID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var targets []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		targets = append(targets, id)
	}
	return targets, rows.Err()
}

// DeleteExpired removes clipboard entries that have passed their expiry time.
func (r *ClipboardRepo) DeleteExpired(ctx context.Context) (int64, error) {
	tag, err := r.pool.Exec(ctx, `DELETE FROM clipboard_entries WHERE expires_at <= now()`)
	if err != nil {
		return 0, err
	}
	return tag.RowsAffected(), nil
}
