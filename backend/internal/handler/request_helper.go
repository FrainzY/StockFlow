package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

const (
	defaultJSONBodyLimit int64 = 1 << 20  // 1 MB
	authJSONBodyLimit    int64 = 16 << 10 // 16 KB
)

func bindJSON(c *gin.Context, request any) error {
	return bindJSONWithLimit(c, request, defaultJSONBodyLimit)
}

func bindAuthJSON(c *gin.Context, request any) error {
	return bindJSONWithLimit(c, request, authJSONBodyLimit)
}

func bindJSONWithLimit(
	c *gin.Context,
	request any,
	maxBytes int64,
) error {
	c.Request.Body = http.MaxBytesReader(
		c.Writer,
		c.Request.Body,
		maxBytes,
	)

	return c.ShouldBindJSON(request)
}
