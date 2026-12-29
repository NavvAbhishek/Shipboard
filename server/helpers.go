package main

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

// fail sends an error message that the web app can show as it is.
func fail(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{"error": message})
}

// failUnexpected logs the real error and sends a general message.
func failUnexpected(c *gin.Context, err error) {
	log.Printf("unexpected error: %v", err)
	fail(c, http.StatusInternalServerError, "The server hit an unexpected problem. Check the terminal for details.")
}

// readID reads the :id part of the URL. It returns false if it already sent an error.
func readID(c *gin.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		fail(c, http.StatusBadRequest, "The id in the address must be a number.")
		return 0, false
	}
	return id, true
}

// readBody reads the JSON body. It returns false if it already sent an error.
func readBody(c *gin.Context, target any) bool {
	if err := c.ShouldBindJSON(target); err != nil {
		fail(c, http.StatusBadRequest, "The request is not valid JSON.")
		return false
	}
	return true
}
