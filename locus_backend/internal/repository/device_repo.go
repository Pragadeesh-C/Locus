package repository

import (
	"context"
	"time"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type DeviceRepo struct {
	pool *pgxpool.Pool
}

func NewDeviceRepo(pool *pgxpool.Pool) *DeviceRepo {
	return &DeviceRepo{pool: pool}
}

func (r *DeviceRepo) Upsert(ctx context.Context, d *model.Device) error {
	query := `
				INSERT INTO devices (tailscale_id, name, type, os, tailscale_ip, last_seen, created_at)
				VALUES ($1, $2, $3, $4, $5, $6, $7)
				ON CONFLICT (tailscale_id) DO UPDATE SET
							name = EXCLUDED.name,
							type = EXCLUDED.type,
							os = EXCLUDED.os,
							tailscale_ip = EXCLUDED.tailscale_ip,
							last_seen = EXCLUDED.last_seen`
	_, err := r.pool.Exec(ctx, query,
		d.TailscaleID,
		d.Name,
		d.Type,
		d.OS,
		d.TailscaleIP,
		d.LastSeen,
		d.CreatedAt,
	)
	return err
}

func (r *DeviceRepo) GetAll(ctx context.Context) ([]model.Device, error) {
	query := `SELECT tailscale_id, name, type, os, tailscale_ip, last_seen, created_at FROM devices ORDER BY name`

	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var devices []model.Device
	for rows.Next() {
		var d model.Device
		if err := rows.Scan(&d.TailscaleID, &d.Name, &d.Type, &d.OS, &d.TailscaleIP, &d.LastSeen, &d.CreatedAt); err != nil {
			return nil, err
		}
		devices = append(devices, d)
	}
	return devices, rows.Err()
}

func (r *DeviceRepo) GetByID(ctx context.Context, id string) (*model.Device, error) {
	query := `SELECT tailscale_id, name, type, os, tailscale_ip, last_seen, created_at 
			  FROM devices WHERE tailscale_id = $1`

	var d model.Device
	err := r.pool.QueryRow(ctx, query, id).Scan(&d.TailscaleID, &d.Name, &d.Type, &d.OS, &d.TailscaleIP, &d.LastSeen, &d.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &d, err
}

func (r *DeviceRepo) GetDeviceCount(ctx context.Context) (online int, total int, err error) {
	query := `SELECT
			 COUNT(*) as total,
			 COUNT(*) FILTER (WHERE last_seen > now() - interval '5 minutes') AS online
			 FROM devices`
	err = r.pool.QueryRow(ctx, query).Scan(&total, &online)
	return
}

func (r *DeviceRepo) UpdateLastSeen(ctx context.Context, id string, lastSeen time.Time) error {
	_, err := r.pool.Exec(ctx, `UPDATE devices SET last_seen = $1 WHERE tailscale_id = $2`, lastSeen, id)
	return err
}
