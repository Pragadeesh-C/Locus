package repository

import (
	"context"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type MediaRepo struct {
	pool *pgxpool.Pool
}

func NewMediaRepo(pool *pgxpool.Pool) *MediaRepo {
	return &MediaRepo{pool: pool}
}

func (r *MediaRepo) Create(ctx context.Context, m *model.MediaFile) error {
	query := `
		INSERT INTO media_files (id, filename, duration, file_size, source_storage, mime_type, storage_path, thumbnail_path, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`
	_, err := r.pool.Exec(ctx, query,
		m.ID, m.Filename, m.Duration, m.FileSize, m.SourceStorage,
		m.MimeType, m.StoragePath, m.ThumbnailPath, m.CreatedAt,
	)
	return err
}

func (r *MediaRepo) GetAll(ctx context.Context) ([]model.MediaFile, error) {
	query := `
		SELECT id, filename, duration, file_size, source_storage, mime_type, storage_path, thumbnail_path, created_at
		FROM media_files
		ORDER BY created_at DESC`
	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var files []model.MediaFile
	for rows.Next() {
		var f model.MediaFile
		if err := rows.Scan(&f.ID, &f.Filename, &f.Duration, &f.FileSize, &f.SourceStorage, &f.MimeType, &f.StoragePath, &f.ThumbnailPath, &f.CreatedAt); err != nil {
			return nil, err
		}
		files = append(files, f)
	}
	return files, rows.Err()
}

func (r *MediaRepo) GetByID(ctx context.Context, id string) (*model.MediaFile, error) {
	query := `
		SELECT id, filename, duration, file_size, source_storage, mime_type, storage_path, thumbnail_path, created_at
		FROM media_files
		WHERE id = $1`
	var f model.MediaFile
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&f.ID, &f.Filename, &f.Duration, &f.FileSize, &f.SourceStorage,
		&f.MimeType, &f.StoragePath, &f.ThumbnailPath, &f.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &f, nil
}
func (r *MediaRepo) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`DELETE FROM media_files WHERE id = $1`, id,
	)
	return err
}
