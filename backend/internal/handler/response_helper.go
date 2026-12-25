package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func respondSuccess(
	c *gin.Context,
	statusCode int,
	message string,
	data any,
) {
	response := gin.H{
		"status": "success",
	}

	if message != "" {
		response["message"] = message
	}

	if data != nil {
		response["data"] = data
	}

	c.JSON(statusCode, response)
}

func respondError(
	c *gin.Context,
	statusCode int,
	message string,
) {
	c.JSON(statusCode, gin.H{
		"status":  "error",
		"message": message,
	})
}

func respondPaginated(
	c *gin.Context,
	data any,
	page int,
	limit int,
	total int64,
) {
	totalPages := int64(0)

	if limit > 0 && total > 0 {
		totalPages = (total-1)/int64(limit) + 1
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   data,
		"pagination": gin.H{
			"page":        page,
			"limit":       limit,
			"total":       total,
			"total_pages": totalPages,
		},
	})
}
