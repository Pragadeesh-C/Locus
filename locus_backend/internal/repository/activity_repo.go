package repository

import (
	"context"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ActivityRepo struct {
	pool *pgxpool.Pool
}

func NewActivityRepo(pool *pgxpool.Pool) *ActivityRepo {
	return &ActivityRepo{pool: pool}
}

func (r *ActivityRepo) Create(ctx context.Context, e *model.ActivityEvent) error {
	_, err := r.pool.Exec(ctx,
		`INSERT INTO activity_events (id, type, source_id, target_id, label, visibility, created_at)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		e.ID, e.Type, e.SourceID, e.TargetID, e.Label, e.Visibility, e.CreatedAt,
	)
	return err
}

func (r *ActivityRepo) GetAll(ctx context.Context, limit int) ([]model.ActivityEvent, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := r.pool.Query(ctx,
		`SELECT id, type, source_id, target_id, label, visibility, created_at
		 FROM activity_events
		 ORDER BY created_at DESC
		 LIMIT $1`, limit,
	)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []model.ActivityEvent
	for rows.Next() {
		var e model.ActivityEvent
		if err := rows.Scan(&e.ID, &e.Type, &e.SourceID, &e.TargetID, &e.Label, &e.Visibility, &e.CreatedAt); err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, rows.Err()
}
