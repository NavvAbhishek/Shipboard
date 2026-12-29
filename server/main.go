package main

import (
	"database/sql"
	"errors"
	"log"
	"os"

	"github.com/gin-gonic/gin"
)

func main() {
	// On this Mac: only this Mac can reach the server, and data is in a file.
	address := "127.0.0.1:8080"
	open := func() (*sql.DB, error) {
		// Set BRANCH_TRACKER_DB to use a different file (handy for testing).
		path := os.Getenv("BRANCH_TRACKER_DB")
		if path == "" {
			path = "data/branch-tracker.db"
		}
		return openDatabase(path)
	}

	// On Vercel, which sets PORT: data is in an online Turso database.
	if port := os.Getenv("PORT"); port != "" {
		address = ":" + port
		open = func() (*sql.DB, error) {
			url, token := os.Getenv("TURSO_DATABASE_URL"), os.Getenv("TURSO_AUTH_TOKEN")
			if url == "" || token == "" {
				return nil, errors.New("set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN")
			}
			return openOnlineDatabase(url, token)
		}
	}

	db, err := open()
	if err != nil {
		log.Fatalf("could not open the database: %v", err)
	}
	defer db.Close()

	log.Printf("API running on %s", address)
	if err := newRouter(db).Run(address); err != nil {
		log.Fatalf("could not start the server: %v", err)
	}
}

// app holds what every handler needs.
type app struct {
	db *sql.DB
}

func newRouter(db *sql.DB) *gin.Engine {
	a := &app{db: db}

	router := gin.Default()
	router.SetTrustedProxies(nil)

	api := router.Group("/api")
	api.GET("/repositories", a.listRepositories)
	api.POST("/repositories", a.createRepository)
	api.PATCH("/repositories/:id", a.updateRepository)
	api.DELETE("/repositories/:id", a.deleteRepository)

	api.GET("/branches", a.listBranches)
	api.POST("/branches", a.createBranch)
	api.POST("/branches/bulk", a.bulkCreateBranches)
	api.PATCH("/branches/:id", a.updateBranch)
	api.DELETE("/branches/:id", a.deleteBranch)

	return router
}
