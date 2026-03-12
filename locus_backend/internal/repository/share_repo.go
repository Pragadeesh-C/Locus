package repository

import (
	"context"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ShareRepo struct {
	pool *pgxpool.Pool
}

func NewShareRepo(pool *pgxpool.Pool) *ShareRepo {
	return &ShareRepo{pool: pool}
}

func (r *ShareRepo) Create(ctx context.Context, s *model.PublicShare) error {
	query := `
		INSERT INTO public_shares (id, type, source_id, name, preview, public_url, created_by, created_at, expires_at, access_count)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`
	_, err := r.pool.Exec(ctx, query,
		s.ID, s.Type, s.SourceID, s.Name, s.Preview, s.PublicURL,
		s.CreatedBy, s.CreatedAt, s.ExpiresAt, s.AccessCount,
	)
	return err
}

func (r *ShareRepo) GetAll(ctx context.Context) ([]model.PublicShare, error) {
	query := `
		SELECT id, type, source_id, name, preview, public_url, created_by, created_at, expires_at, access_count
		FROM public_shares
		ORDER BY created_at DESC`
	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var shares []model.PublicShare
	for rows.Next() {
		var s model.PublicShare
		if err := rows.Scan(&s.ID, &s.Type, &s.SourceID, &s.Name, &s.Preview, &s.PublicURL, &s.CreatedBy, &s.CreatedAt, &s.ExpiresAt, &s.AccessCount); err != nil {
			return nil, err
		}
		shares = append(shares, s)
	}
	return shares, rows.Err()
}

func (r *ShareRepo) GetByID(ctx context.Context, id string) (*model.PublicShare, error) {
	query := `
		SELECT id, type, source_id, name, preview, public_url, created_by, created_at, expires_at, access_count
		FROM public_shares
		WHERE id = $1`
	var s model.PublicShare
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&s.ID, &s.Type, &s.SourceID, &s.Name, &s.Preview, &s.PublicURL,
		&s.CreatedBy, &s.CreatedAt, &s.ExpiresAt, &s.AccessCount,
	)
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func (r *ShareRepo) IncrementAccessCount(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE public_shares SET access_count = access_count + 1 WHERE id = $1`, id,
	)
	return err
}
func (r *ShareRepo) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`DELETE FROM public_shares WHERE id = $1`, id,
	)
	return err
}
