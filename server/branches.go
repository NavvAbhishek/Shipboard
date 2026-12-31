package main

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type branch struct {
	ID           int64  `json:"id"`
	RepositoryID int64  `json:"repository_id"`
	Name         string `json:"name"`
	Stage        string `json:"stage"`
	Date         string `json:"date"` // like 2026-01-31, or empty
	Notes        string `json:"notes"`
	CreatedAt    string `json:"created_at"`
	UpdatedAt    string `json:"updated_at"`
}

const branchColumns = `id, repository_id, name, stage, date, notes, created_at, updated_at`

// scanBranch works for both a single row and a list of rows.
func scanBranch(row interface{ Scan(...any) error }) (branch, error) {
	var b branch
	err := row.Scan(&b.ID, &b.RepositoryID, &b.Name, &b.Stage, &b.Date, &b.Notes, &b.CreatedAt, &b.UpdatedAt)
	return b, err
}

func (a *app) listBranches(c *gin.Context) {
	rows, err := a.db.Query(`SELECT ` + branchColumns + ` FROM branches ORDER BY name COLLATE NOCASE, id`)
	if err != nil {
		failUnexpected(c, err)
		return
	}
	defer rows.Close()

	branches := []branch{}
	for rows.Next() {
		b, err := scanBranch(rows)
		if err != nil {
			failUnexpected(c, err)
			return
		}
		branches = append(branches, b)
	}
	if err := rows.Err(); err != nil {
		failUnexpected(c, err)
		return
	}
	c.JSON(http.StatusOK, branches)
}

func (a *app) createBranch(c *gin.Context) {
	var b branch
	if !readBody(c, &b) {
		return
	}
	if message := cleanBranch(&b); message != "" {
		fail(c, http.StatusBadRequest, message)
		return
	}

	if !a.checkRepository(c, b.RepositoryID) {
		return
	}

	createdAt := now()
	saved, err := scanBranch(a.db.QueryRow(
		`INSERT INTO branches (repository_id, name, type, stage, date, notes, created_at, updated_at)
		 VALUES (?, ?, 'feature', ?, ?, ?, ?, ?) RETURNING `+branchColumns,
		b.RepositoryID, b.Name, b.Stage, b.Date, b.Notes, createdAt, createdAt,
	))
	if err != nil {
		failBranchWrite(c, err, b.Name)
		return
	}
	c.JSON(http.StatusCreated, saved)
}

// updateBranch changes only the fields that were sent, so the stage buttons
// can send just {"stage": "production"}.
func (a *app) updateBranch(c *gin.Context) {
	id, ok := readID(c)
	if !ok {
		return
	}

	b, err := scanBranch(a.db.QueryRow(`SELECT `+branchColumns+` FROM branches WHERE id = ?`, id))
	if err != nil {
		failBranchWrite(c, err, "")
		return
	}

	// Reading the JSON on top of the saved branch keeps every field that was not sent.
	if !readBody(c, &b) {
		return
	}
	if message := cleanBranch(&b); message != "" {
		fail(c, http.StatusBadRequest, message)
		return
	}

	if !a.checkRepository(c, b.RepositoryID) {
		return
	}

	saved, err := scanBranch(a.db.QueryRow(
		`UPDATE branches SET repository_id = ?, name = ?, stage = ?, date = ?, notes = ?, updated_at = ?
		 WHERE id = ? RETURNING `+branchColumns,
		b.RepositoryID, b.Name, b.Stage, b.Date, b.Notes, now(), id,
	))
	if err != nil {
		failBranchWrite(c, err, b.Name)
		return
	}
	c.JSON(http.StatusOK, saved)
}

func (a *app) deleteBranch(c *gin.Context) {
	id, ok := readID(c)
	if !ok {
		return
	}

	result, err := a.db.Exec(`DELETE FROM branches WHERE id = ?`, id)
	if err != nil {
		failUnexpected(c, err)
		return
	}
	if count, _ := result.RowsAffected(); count == 0 {
		fail(c, http.StatusNotFound, "That branch no longer exists.")
		return
	}
	c.Status(http.StatusNoContent)
}

type bulkInput struct {
	RepositoryID int64  `json:"repository_id"`
	Stage        string `json:"stage"`
	Branches     []struct {
		Name string `json:"name"`
	} `json:"branches"`
}

// bulkCreateBranches saves many branches at once. Names that already exist are
// skipped and reported. If any branch is invalid, nothing is saved.
func (a *app) bulkCreateBranches(c *gin.Context) {
	var input bulkInput
	if !readBody(c, &input) {
		return
	}
	if len(input.Branches) == 0 {
		fail(c, http.StatusBadRequest, "Add at least one branch name.")
		return
	}

	if !a.checkRepository(c, input.RepositoryID) {
		return
	}

	tx, err := a.db.Begin()
	if err != nil {
		failUnexpected(c, err)
		return
	}
	defer tx.Rollback() // Does nothing once Commit has succeeded.

	createdAt := now()
	added, skipped := []string{}, []string{}
	for _, item := range input.Branches {
		b := branch{RepositoryID: input.RepositoryID, Name: item.Name, Stage: input.Stage}
		if message := cleanBranch(&b); message != "" {
			fail(c, http.StatusBadRequest, message)
			return
		}

		result, err := tx.Exec(
			`INSERT INTO branches (repository_id, name, type, stage, created_at, updated_at)
			 VALUES (?, ?, 'feature', ?, ?, ?) ON CONFLICT (repository_id, name) DO NOTHING`,
			b.RepositoryID, b.Name, b.Stage, createdAt, createdAt,
		)
		if err != nil {
			failBranchWrite(c, err, b.Name)
			return
		}
		if count, _ := result.RowsAffected(); count == 0 {
			skipped = append(skipped, b.Name)
		} else {
			added = append(added, b.Name)
		}
	}

	if err := tx.Commit(); err != nil {
		failUnexpected(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"added": added, "skipped": skipped})
}

// cleanBranch trims the text fields and returns a message if something is wrong.
func cleanBranch(b *branch) string {
	b.Name = strings.TrimSpace(b.Name)
	b.Notes = strings.TrimSpace(b.Notes)

	switch {
	case b.RepositoryID == 0:
		return "Choose a repository."
	case b.Name == "":
		return "Enter a branch name."
	case len(strings.Fields(b.Name)) > 1:
		return "Branch names can't contain spaces: " + b.Name
	case b.Stage != "developing" && b.Stage != "production":
		return "Stage must be developing or production."
	case b.Date != "" && !isDay(b.Date):
		return "The date must look like 2026-01-31."
	}
	return ""
}

// isDay reports whether text is a real day, written like 2026-01-31.
func isDay(text string) bool {
	_, err := time.Parse("2006-01-02", text)
	return err == nil
}

func failBranchWrite(c *gin.Context, err error, name string) {
	switch {
	case errors.Is(err, sql.ErrNoRows):
		fail(c, http.StatusNotFound, "That branch no longer exists.")
	case isDuplicate(err):
		fail(c, http.StatusConflict, "This repository already has a branch named "+name+".")
	default:
		failUnexpected(c, err)
	}
}
