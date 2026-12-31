package main

import (
	"database/sql"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/tursodatabase/libsql-client-go/libsql"
	_ "modernc.org/sqlite"
)

// The app no longer uses branches.type. The column stays because existing
// databases have it and require a value.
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
	date          TEXT NOT NULL DEFAULT '',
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

	// SQLite ignores foreign keys (REFERENCES) unless asked.
	db, err := sql.Open("sqlite", path+"?_pragma=foreign_keys(1)")
	if err != nil {
		return nil, err
	}

	// One connection is plenty for one person and avoids "database is locked".
	db.SetMaxOpenConns(1)
	return prepareTables(db)
}

// openOnlineDatabase connects to a Turso database, used when the app is on Vercel.
func openOnlineDatabase(url, token string) (*sql.DB, error) {
	connector, err := libsql.NewConnector(url, libsql.WithAuthToken(token))
	if err != nil {
		return nil, err
	}
	return prepareTables(sql.OpenDB(connector))
}

// prepareTables creates or updates the tables. It closes db if that fails.
func prepareTables(db *sql.DB) (*sql.DB, error) {
	if _, err := db.Exec(schema); err != nil {
		db.Close()
		return nil, err
	}
	// Databases made by older versions of the app don't have these columns yet.
	if err := addTextColumn(db, "repositories", "nickname"); err != nil {
		db.Close()
		return nil, err
	}
	if err := addTextColumn(db, "branches", "date"); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

// addTextColumn adds an empty text column to a table that doesn't have it yet.
func addTextColumn(db *sql.DB, table, column string) error {
	var count int
	err := db.QueryRow(`SELECT COUNT(*) FROM pragma_table_info(?) WHERE name = ?`, table, column).Scan(&count)
	if err != nil || count > 0 {
		return err
	}
	_, err = db.Exec(`ALTER TABLE ` + table + ` ADD COLUMN ` + column + ` TEXT NOT NULL DEFAULT ''`)
	// Vercel can start two servers at once, and the other one may have just added it.
	if err != nil && strings.Contains(err.Error(), "duplicate column name") {
		return nil
	}
	return err
}

// now returns the current UTC time as text, e.g. 2026-01-31T09:30:00.123Z.
func now() string {
	return time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
}

// isDuplicate reports whether an error means "this name is already used".
// SQLite and Turso use different error types, but the same words.
func isDuplicate(err error) bool {
	return strings.Contains(err.Error(), "UNIQUE constraint failed")
}
