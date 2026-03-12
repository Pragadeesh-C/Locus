package repository

import (
	"context"
	"fmt"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type TransferRepo struct {
	pool *pgxpool.Pool
}

func NewTransferRepo(pool *pgxpool.Pool) *TransferRepo {
	return &TransferRepo{pool: pool}
}

func (r *TransferRepo) Create(ctx context.Context, t *model.FileTransfer) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	query := `
			  INSERT INTO file_transfers (id, filename, file_size, source_device, visibility, status, progress, storage_path, created_at, public_url)
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`

	_, err = tx.Exec(ctx, query, t.ID, t.Filename, t.FileSize, t.SourceDevice, t.Visibility, t.Status, t.Progress, t.StoragePath, t.CreatedAt, t.PublicURL)
	if err != nil {
		return err
	}

	for _, deviceID := range t.TargetDevices {
		_, err = tx.Exec(ctx,
			`INSERT INTO transfer_targets (transfer_id, device_id)
			 VALUES ($1, $2)`,
			t.ID, deviceID)
		if err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

func (r *TransferRepo) GetAll(ctx context.Context, visibility, deviceTailscaleID, scope string) ([]model.FileTransfer, error) {
	argIdx := 1
	args := []any{}

	var query string
	switch scope {
	case "sent":
		query = `
			SELECT ft.id, ft.filename, ft.file_size, ft.source_device, ft.visibility, ft.status, ft.progress, ft.storage_path, ft.created_at, ft.public_url
			FROM file_transfers ft
			WHERE ft.source_device = $1`
		args = append(args, deviceTailscaleID)
		argIdx++
	case "received":
		query = `
			SELECT ft.id, ft.filename, ft.file_size, ft.source_device, ft.visibility, ft.status, ft.progress, ft.storage_path, ft.created_at, ft.public_url
			FROM file_transfers ft
			JOIN transfer_targets tt ON tt.transfer_id = ft.id
			WHERE tt.device_id = $1`
		args = append(args, deviceTailscaleID)
		argIdx++
	default:
		query = `
			SELECT DISTINCT ft.id, ft.filename, ft.file_size, ft.source_device, ft.visibility, ft.status, ft.progress, ft.storage_path, ft.created_at, ft.public_url
			FROM file_transfers ft
			LEFT JOIN transfer_targets tt ON tt.transfer_id = ft.id
			WHERE (ft.source_device = $1 OR tt.device_id = $1)
		`
		args = append(args, deviceTailscaleID)
		argIdx++
	}

	if visibility != "" {
		query += ` AND ft.visibility = $` + fmt.Sprintf("%d", argIdx)
		args = append(args, visibility)
		argIdx++
	}

	query += ` ORDER BY ft.created_at DESC`

	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transfers []model.FileTransfer
	for rows.Next() {
		var t model.FileTransfer
		if err := rows.Scan(&t.ID, &t.Filename, &t.FileSize, &t.SourceDevice, &t.Visibility, &t.Status, &t.Progress, &t.StoragePath, &t.CreatedAt, &t.PublicURL); err != nil {
			return nil, err
		}
		transfers = append(transfers, t)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range transfers {
		targets, err := r.getTargets(ctx, transfers[i].ID)
		if err != nil {
			return nil, err
		}
		transfers[i].TargetDevices = targets
	}

	return transfers, nil
}

func (r *TransferRepo) GetByID(ctx context.Context, id string) (*model.FileTransfer, error) {
	query := `
			SELECT id, filename, file_size, source_device, visibility, status, progress, storage_path, created_at, public_url
			FROM file_transfers
			WHERE id = $1`

	var t model.FileTransfer
	err := r.pool.QueryRow(ctx, query, id).Scan(&t.ID, &t.Filename, &t.FileSize, &t.SourceDevice, &t.Visibility, &t.Status, &t.Progress, &t.StoragePath, &t.CreatedAt, &t.PublicURL)
	if err != nil {
		return nil, err
	}

	targets, err := r.getTargets(ctx, t.ID)
	if err != nil {
		return nil, err
	}
	t.TargetDevices = targets

	return &t, nil
}

func (r *TransferRepo) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`DELETE FROM file_transfers WHERE id = $1`,
		id,
	)
	return err
}

func (r *TransferRepo) UpdateStatus(ctx context.Context, id, status string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE file_transfers SET status = $1 WHERE id = $2`,
		status, id,
	)
	return err
}

func (r *TransferRepo) UpdateProgress(ctx context.Context, id string, progress int) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE file_transfers SET progress = $1 WHERE id = $2`,
		progress, id,
	)
	return err
}

func (r *TransferRepo) getTargets(ctx context.Context, transferID string) ([]string, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT device_id FROM transfer_targets WHERE transfer_id = $1`,
		transferID,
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
