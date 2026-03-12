package storage

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
)

type FileStorage struct {
	basePath string
}

func NewFileStorage(basePath string) *FileStorage {
	return &FileStorage{basePath: basePath}
}

// Save writes a file to {basePath}/{subdir}/{id}/{filename} and returns the full path.
func (fs *FileStorage) Save(subdir, id, filename string, reader io.Reader) (string, error) {
	dir := filepath.Join(fs.basePath, subdir, id)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return "", fmt.Errorf("creating directory: %w", err)
	}

	fullPath := filepath.Join(dir, filename)
	file, err := os.Create(fullPath)
	if err != nil {
		return "", fmt.Errorf("creating file: %w", err)
	}
	defer file.Close()

	if _, err := io.Copy(file, reader); err != nil {
		return "", fmt.Errorf("writing file: %w", err)
	}

	return fullPath, nil
}

// Get opens a file for reading
func (fs *FileStorage) Get(path string) (*os.File, error) {
	return os.Open(path)
}

// Delete removes a file and its parent id directory if empty
func (fs *FileStorage) Delete(path string) error {
	if err := os.Remove(path); err != nil {
		return err
	}

	// Try to remove parent dir (the id directory), ignore error if not empty
	dir := filepath.Dir(path)
	_ = os.Remove(dir)

	return nil
}

// Size returns the file size in bytes.
func (fs *FileStorage) Size(path string) (int64, error) {
	info, err := os.Stat(path)
	if err != nil {
		return 0, err
	}

	return info.Size(), nil
}
