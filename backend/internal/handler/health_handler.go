package handler

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type HealthHandler struct {
	db *pgxpool.Pool
}

func NewHealthHandler(db *pgxpool.Pool) *HealthHandler {
	return &HealthHandler{db: db}
}

type HealthSuccessResponse struct {
	Status  string `json:"status" example:"ok"`
	Message string `json:"message" example:"StockFlow API is running"`
}

type DatabaseHealthSuccessResponse struct {
	Status   string `json:"status" example:"ok"`
	Database string `json:"database" example:"connected"`
}

type DatabaseHealthErrorResponse struct {
	Status   string `json:"status" example:"unhealthy"`
	Database string `json:"database" example:"disconnected"`
	Message  string `json:"message" example:"database connection failed"`
}

// Check godoc
// @Summary Check API health
// @Description Check whether the StockFlow API is running.
// @Tags Health
// @Produce json
// @Success 200 {object} HealthSuccessResponse
// @Router /health [get]
func (h *HealthHandler) Check(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "ok",
		"message": "StockFlow API is running",
	})
}

// CheckDatabase godoc
// @Summary Check database health
// @Description Check whether the API can connect to PostgreSQL. The database ping has a 3-second timeout.
// @Tags Health
// @Produce json
// @Success 200 {object} DatabaseHealthSuccessResponse
// @Failure 503 {object} DatabaseHealthErrorResponse
// @Router /health/db [get]
func (h *HealthHandler) CheckDatabase(c *gin.Context) {
	ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
	defer cancel()

	if err := h.db.Ping(ctx); err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"status":   "unhealthy",
			"database": "disconnected",
			"message":  "database connection failed",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":   "ok",
		"database": "connected",
	})
}
