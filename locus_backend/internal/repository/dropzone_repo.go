package repository

import (
	"context"

	"github.com/Pragadeesh-C/locus/internal/model"
	"github.com/jackc/pgx/v5/pgxpool"
)

type DropZoneRepo struct {
	pool *pgxpool.Pool
}

func NewDropZoneRepo(pool *pgxpool.Pool) *DropZoneRepo {
	return &DropZoneRepo{pool: pool}
}

func (r *DropZoneRepo) Create(ctx context.Context, f *model.DropZoneFile) error {
	query := `
			 INSERT INTO dropzone_files (id, filename, file_size, uploaded_by, uploaded_at, mime_type, storage_path)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)`

	_, err := r.pool.Exec(ctx, query, f.ID, f.Filename, f.FileSize, f.UploadedBy, f.UploadedAt, f.MimeType, f.StoragePath)
	if err != nil {
		return err
	}

	return nil
}

func (r *DropZoneRepo) GetAll(ctx context.Context) ([]model.DropZoneFile, error) {
	query := `
			SELECT id, filename, file_size, uploaded_by, uploaded_at, mime_type, storage_path
			FROM dropzone_files
			ORDER BY uploaded_at DESC`

	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var files []model.DropZoneFile
	for rows.Next() {
		var f model.DropZoneFile
		if err := rows.Scan(&f.ID, &f.Filename, &f.FileSize, &f.UploadedBy, &f.UploadedAt, &f.MimeType, &f.StoragePath); err != nil {
			return nil, err
		}
		files = append(files, f)
	}

	return files, rows.Err()
}

func (r *DropZoneRepo) GetByID(ctx context.Context, id string) (*model.DropZoneFile, error) {
	query := `
			SELECT id, filename, file_size, uploaded_by, uploaded_at, mime_type, storage_path
			FROM dropzone_files
			WHERE id = $1`

	var f model.DropZoneFile
	err := r.pool.QueryRow(ctx, query, id).Scan(&f.ID, &f.Filename, &f.FileSize, &f.UploadedBy, &f.UploadedAt, &f.MimeType, &f.StoragePath)
	if err != nil {
		return nil, err
	}

	return &f, nil
}

func (r *DropZoneRepo) Delete(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx,
		`DELETE FROM dropzone_files WHERE id = $1`,
		id,
	)
	return err
}
