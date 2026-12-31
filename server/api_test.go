package main

import (
	"database/sql"
	"encoding/json"
	"net/http/httptest"
	"path/filepath"
	"reflect"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

// newTestAPI returns a function that calls the API on a fresh temporary
// database and checks the status code.
func newTestAPI(t *testing.T) func(method, path, body string, wantStatus int, result any) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	db, err := openDatabase(filepath.Join(t.TempDir(), "a folder", "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	router := newRouter(db)

	return func(method, path, body string, wantStatus int, result any) {
		t.Helper()
		response := httptest.NewRecorder()
		router.ServeHTTP(response, httptest.NewRequest(method, "/api"+path, strings.NewReader(body)))
		if response.Code != wantStatus {
			t.Fatalf("%s %s %s: got status %d, want %d: %s", method, path, body, response.Code, wantStatus, response.Body)
		}
		if result != nil {
			if err := json.Unmarshal(response.Body.Bytes(), result); err != nil {
				t.Fatal(err)
			}
		}
	}
}

func TestEmptyListsAreArrays(t *testing.T) {
	call := newTestAPI(t)
	var list []any
	call("GET", "/repositories", "", 200, &list)
	if list == nil {
		t.Error("repositories should be [] and not null")
	}
	list = nil
	call("GET", "/branches", "", 200, &list)
	if list == nil {
		t.Error("branches should be [] and not null")
	}
}

func TestRepositories(t *testing.T) {
	call := newTestAPI(t)
	var repo repository
	call("POST", "/repositories", `{"name":"  web-app  "}`, 201, &repo)
	if repo.Name != "web-app" || repo.CreatedAt == "" {
		t.Errorf("unexpected repository: %+v", repo)
	}
	call("POST", "/repositories", `{"name":"api"}`, 201, nil)

	call("POST", "/repositories", `{"name":"web-app"}`, 409, nil)
	call("POST", "/repositories", `{"name":"   "}`, 400, nil)
	call("POST", "/repositories", `not json`, 400, nil)

	call("PATCH", "/repositories/1", `{"name":"website"}`, 200, &repo)
	if repo.Name != "website" {
		t.Errorf("rename failed: %+v", repo)
	}
	call("PATCH", "/repositories/1", `{"name":"api"}`, 409, nil)
	call("PATCH", "/repositories/99", `{"name":"x"}`, 404, nil)
	call("PATCH", "/repositories/abc", `{"name":"x"}`, 400, nil)
	call("DELETE", "/repositories/99", "", 404, nil)
}

func TestNicknames(t *testing.T) {
	call := newTestAPI(t)
	var repo repository
	call("POST", "/repositories", `{"name":"a-very-long-name","nickname":"  Shop  "}`, 201, &repo)
	if repo.Nickname != "Shop" {
		t.Errorf("unexpected repository: %+v", repo)
	}
	call("POST", "/repositories", `{"name":"orders"}`, 201, nil)

	// Sorted by the nickname, or the name if there is none.
	var list []repository
	call("GET", "/repositories", "", 200, &list)
	if len(list) != 2 || list[0].Name != "orders" || list[1].Nickname != "Shop" {
		t.Errorf("unexpected list: %+v", list)
	}

	call("PATCH", "/repositories/1", `{"name":"a-very-long-name","nickname":""}`, 200, &repo)
	if repo.Nickname != "" {
		t.Errorf("nickname was not removed: %+v", repo)
	}
}

func TestOldDatabaseGetsNewColumns(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	old, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	_, err = old.Exec(`
		CREATE TABLE repositories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL);
		CREATE TABLE branches (
			id INTEGER PRIMARY KEY AUTOINCREMENT, repository_id INTEGER NOT NULL, name TEXT NOT NULL,
			type TEXT NOT NULL CHECK (type IN ('feature', 'bugfix')), stage TEXT NOT NULL,
			notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE (repository_id, name));
		INSERT INTO repositories (name, created_at) VALUES ('kept', '2026-01-01T00:00:00.000Z');
		INSERT INTO branches (repository_id, name, type, stage, notes, created_at, updated_at)
			VALUES (1, 'bugfix/kept', 'bugfix', 'production', '12-28', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');`)
	if err != nil {
		t.Fatal(err)
	}
	old.Close()

	// Open it twice: the second time the columns are already there.
	for range 2 {
		db, err := openDatabase(path)
		if err != nil {
			t.Fatal(err)
		}
		var name, nickname string
		if err := db.QueryRow(`SELECT name, nickname FROM repositories`).Scan(&name, &nickname); err != nil {
			t.Fatal(err)
		}
		if name != "kept" || nickname != "" {
			t.Errorf("got name %q and nickname %q", name, nickname)
		}
		b, err := scanBranch(db.QueryRow(`SELECT ` + branchColumns + ` FROM branches`))
		if err != nil {
			t.Fatal(err)
		}
		if b.Name != "bugfix/kept" || b.Stage != "production" || b.Notes != "12-28" || b.Date != "" {
			t.Errorf("unexpected branch: %+v", b)
		}
		db.Close()
	}
}

func TestDeletingRepositoryDeletesOnlyItsBranches(t *testing.T) {
	call := newTestAPI(t)
	call("POST", "/repositories", `{"name":"one"}`, 201, nil)
	call("POST", "/repositories", `{"name":"two"}`, 201, nil)
	call("POST", "/branches", `{"repository_id":1,"name":"feature/a","stage":"developing"}`, 201, nil)
	call("POST", "/branches", `{"repository_id":2,"name":"feature/a","stage":"developing"}`, 201, nil)

	call("DELETE", "/repositories/1", "", 204, nil)
	var branches []branch
	call("GET", "/branches", "", 200, &branches)
	if len(branches) != 1 || branches[0].RepositoryID != 2 {
		t.Errorf("unexpected branches left: %+v", branches)
	}
}

func TestBranches(t *testing.T) {
	call := newTestAPI(t)
	call("POST", "/repositories", `{"name":"one"}`, 201, nil)
	var b branch
	call("POST", "/branches", `{"repository_id":1,"name":"feature/a","stage":"developing","date":"2026-12-28","notes":"hello"}`, 201, &b)
	call("POST", "/branches", `{"repository_id":1,"name":"bugfix/b","stage":"production"}`, 201, nil)

	for body, status := range map[string]int{
		`{"repository_id":1,"name":"feature/a","stage":"developing"}`:             409,
		`{"repository_id":99,"name":"feature/x","stage":"developing"}`:            400,
		`{"name":"feature/x","stage":"developing"}`:                               400,
		`{"repository_id":1,"name":" ","stage":"developing"}`:                     400,
		`{"repository_id":1,"name":"has space","stage":"developing"}`:             400,
		`{"repository_id":1,"name":"x","stage":"developing","date":"2026-02-30"}`: 400,
		`{"repository_id":1,"name":"x","stage":"testing"}`:                        400,
	} {
		call("POST", "/branches", body, status, nil)
	}

	// Changing only the stage keeps everything else. An id in the body is ignored.
	var moved branch
	call("PATCH", "/branches/1", `{"id":2,"stage":"production"}`, 200, &moved)
	if moved.ID != 1 || moved.Stage != "production" || moved.Name != b.Name || moved.Notes != "hello" || moved.Date != "2026-12-28" || moved.CreatedAt != b.CreatedAt {
		t.Errorf("unexpected branch after stage change: %+v", moved)
	}

	call("PATCH", "/branches/1", `{"notes":""}`, 200, &moved)
	if moved.Notes != "" {
		t.Errorf("notes were not cleared: %+v", moved)
	}
	call("PATCH", "/branches/1", `{"date":"2026-12-30"}`, 200, &moved)
	if moved.Date != "2026-12-30" {
		t.Errorf("date was not changed: %+v", moved)
	}
	call("PATCH", "/branches/1", `{"date":""}`, 200, &moved)
	if moved.Date != "" {
		t.Errorf("date was not removed: %+v", moved)
	}
	call("PATCH", "/branches/1", `{"date":"12-30"}`, 400, nil)
	call("PATCH", "/branches/1", `{"stage":"nope"}`, 400, nil)
	call("PATCH", "/branches/1", `{"stage":"development"}`, 400, nil)
	call("PATCH", "/branches/1", `{"name":"bugfix/b"}`, 409, nil)
	call("PATCH", "/branches/99", `{"stage":"production"}`, 404, nil)

	call("DELETE", "/branches/1", "", 204, nil)
	call("DELETE", "/branches/1", "", 404, nil)
}

func TestBulkAdd(t *testing.T) {
	call := newTestAPI(t)
	call("POST", "/repositories", `{"name":"one"}`, 201, nil)
	call("POST", "/branches", `{"repository_id":1,"name":"feature/old","stage":"production"}`, 201, nil)

	var result struct{ Added, Skipped []string }
	call("POST", "/branches/bulk", `{"repository_id":1,"stage":"developing","branches":[
		{"name":"feature/old"},
		{"name":"feature/new"},
		{"name":"bugfix/new"},
		{"name":"feature/new"}]}`, 200, &result)
	if !reflect.DeepEqual(result.Added, []string{"feature/new", "bugfix/new"}) {
		t.Errorf("added: %v", result.Added)
	}
	if !reflect.DeepEqual(result.Skipped, []string{"feature/old", "feature/new"}) {
		t.Errorf("skipped: %v", result.Skipped)
	}

	// One invalid branch means nothing is saved.
	call("POST", "/branches/bulk", `{"repository_id":1,"stage":"developing","branches":[
		{"name":"feature/ok"},{"name":"has space"}]}`, 400, nil)
	call("POST", "/branches/bulk", `{"repository_id":1,"stage":"developing","branches":[]}`, 400, nil)
	call("POST", "/branches/bulk", `{"repository_id":99,"stage":"developing","branches":[{"name":"a"}]}`, 400, nil)

	var branches []branch
	call("GET", "/branches", "", 200, &branches)
	if len(branches) != 3 {
		t.Errorf("got %d branches, want 3", len(branches))
	}
	for _, b := range branches {
		if b.Name == "feature/old" && b.Stage != "production" {
			t.Error("bulk add changed a branch it should have skipped")
		}
	}
}
