package main

import (
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"time"

	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"
)

const schema = `
CREATE TABLE IF NOT EXISTS repositories (
	id         INTEGER PRIMARY KEY AUTOINCREMENT,
	name       TEXT NOT NULL UNIQUE,
	nickname   TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS branches (
	id            INTEGER PRIMARY KEY AUTOINCREMENT,
	repository_id INTEGER NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
	name          TEXT NOT NULL,
	type          TEXT NOT NULL CHECK (type IN ('feature', 'bugfix')),
	stage         TEXT NOT NULL CHECK (stage IN ('developing', 'production')),
	notes         TEXT NOT NULL DEFAULT '',
	created_at    TEXT NOT NULL,
	updated_at    TEXT NOT NULL,
	UNIQUE (repository_id, name)
);`

// openDatabase opens the SQLite file, creating it and its tables if needed.
func openDatabase(path string) (*sql.DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}

	// SQLite ignores foreign keys unless asked. We need them so that
	// deleting a repository also deletes its branches.
	db, err := sql.Open("sqlite", path+"?_pragma=foreign_keys(1)")
	if err != nil {
		return nil, err
	}

	// One connection is plenty for one person and avoids "database is locked".
	db.SetMaxOpenConns(1)

	if _, err := db.Exec(schema); err != nil {
		db.Close()
		return nil, err
	}
	if err := addNicknameColumn(db); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

// addNicknameColumn updates database files made before nicknames existed.
func addNicknameColumn(db *sql.DB) error {
	var count int
	err := db.QueryRow(`SELECT COUNT(*) FROM pragma_table_info('repositories') WHERE name = 'nickname'`).Scan(&count)
	if err != nil || count > 0 {
		return err
	}
	_, err = db.Exec(`ALTER TABLE repositories ADD COLUMN nickname TEXT NOT NULL DEFAULT ''`)
	return err
}

// now returns the current UTC time as text, e.g. 2026-01-31T09:30:00.123Z.
func now() string {
	return time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
}

// isDuplicate reports whether an error means "this name is already used".
func isDuplicate(err error) bool {
	var sqliteErr *sqlite.Error
	return errors.As(err, &sqliteErr) && sqliteErr.Code() == sqlite3.SQLITE_CONSTRAINT_UNIQUE
}

// isMissingRepository reports whether an error means "that repository does not exist".
func isMissingRepository(err error) bool {
	var sqliteErr *sqlite.Error
	return errors.As(err, &sqliteErr) && sqliteErr.Code() == sqlite3.SQLITE_CONSTRAINT_FOREIGNKEY
}
