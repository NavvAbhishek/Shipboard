package main

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

type repository struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Nickname  string `json:"nickname"` // optional short name, empty if not set
	CreatedAt string `json:"created_at"`
}

type repositoryInput struct {
	Name     string `json:"name"`
	Nickname string `json:"nickname"`
}

func (a *app) listRepositories(c *gin.Context) {
	// Sort by what the page shows: the nickname, or the name if there is none.
	rows, err := a.db.Query(`
		SELECT id, name, nickname, created_at FROM repositories
		ORDER BY COALESCE(NULLIF(nickname, ''), name) COLLATE NOCASE, name`)
	if err != nil {
		failUnexpected(c, err)
		return
	}
	defer rows.Close()

	repositories := []repository{}
	for rows.Next() {
		var r repository
		if err := rows.Scan(&r.ID, &r.Name, &r.Nickname, &r.CreatedAt); err != nil {
			failUnexpected(c, err)
			return
		}
		repositories = append(repositories, r)
	}
	if err := rows.Err(); err != nil {
		failUnexpected(c, err)
		return
	}
	c.JSON(http.StatusOK, repositories)
}

func (a *app) createRepository(c *gin.Context) {
	input, ok := readRepository(c)
	if !ok {
		return
	}

	var r repository
	err := a.db.QueryRow(
		`INSERT INTO repositories (name, nickname, created_at) VALUES (?, ?, ?) RETURNING id, name, nickname, created_at`,
		input.Name, input.Nickname, now(),
	).Scan(&r.ID, &r.Name, &r.Nickname, &r.CreatedAt)
	if err != nil {
		failRepositoryWrite(c, err, input.Name)
		return
	}
	c.JSON(http.StatusCreated, r)
}

func (a *app) updateRepository(c *gin.Context) {
	id, ok := readID(c)
	if !ok {
		return
	}
	input, ok := readRepository(c)
	if !ok {
		return
	}

	var r repository
	err := a.db.QueryRow(
		`UPDATE repositories SET name = ?, nickname = ? WHERE id = ? RETURNING id, name, nickname, created_at`,
		input.Name, input.Nickname, id,
	).Scan(&r.ID, &r.Name, &r.Nickname, &r.CreatedAt)
	if err != nil {
		failRepositoryWrite(c, err, input.Name)
		return
	}
	c.JSON(http.StatusOK, r)
}

// deleteRepository also deletes the repository's branches (ON DELETE CASCADE in db.go).
func (a *app) deleteRepository(c *gin.Context) {
	id, ok := readID(c)
	if !ok {
		return
	}

	result, err := a.db.Exec(`DELETE FROM repositories WHERE id = ?`, id)
	if err != nil {
		failUnexpected(c, err)
		return
	}
	if count, _ := result.RowsAffected(); count == 0 {
		fail(c, http.StatusNotFound, "That repository no longer exists.")
		return
	}
	c.Status(http.StatusNoContent)
}

func readRepository(c *gin.Context) (repositoryInput, bool) {
	var input repositoryInput
	if !readBody(c, &input) {
		return input, false
	}
	input.Name = strings.TrimSpace(input.Name)
	input.Nickname = strings.TrimSpace(input.Nickname)
	if input.Name == "" {
		fail(c, http.StatusBadRequest, "Enter a repository name.")
		return input, false
	}
	return input, true
}

func failRepositoryWrite(c *gin.Context, err error, name string) {
	switch {
	case errors.Is(err, sql.ErrNoRows):
		fail(c, http.StatusNotFound, "That repository no longer exists.")
	case isDuplicate(err):
		fail(c, http.StatusConflict, "You already have a repository named "+name+".")
	default:
		failUnexpected(c, err)
	}
}
