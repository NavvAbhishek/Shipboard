package main

import (
	"database/sql"
	"log"
	"os"

	"github.com/gin-gonic/gin"
)

// Only this Mac can reach the server, because it listens on 127.0.0.1.
const address = "127.0.0.1:8080"

func main() {
	// Set BRANCH_TRACKER_DB to use a different database file (handy for testing).
	dbPath := os.Getenv("BRANCH_TRACKER_DB")
	if dbPath == "" {
		dbPath = "data/branch-tracker.db"
	}

	db, err := openDatabase(dbPath)
	if err != nil {
		log.Fatalf("could not open the database: %v", err)
	}
	defer db.Close()

	log.Printf("API running on http://%s, database file: %s", address, dbPath)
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
