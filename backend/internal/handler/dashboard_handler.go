package handler

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type DashboardHandler struct {
	dashboardService *service.DashboardService
}

func NewDashboardHandler(
	dashboardService *service.DashboardService,
) *DashboardHandler {
	return &DashboardHandler{
		dashboardService: dashboardService,
	}
}

type DashboardSummarySuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Dashboard summary berhasil diambil"`
	Data    any    `json:"data"`
}

type DashboardLowStockSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Message    string `json:"message" example:"Low stock products berhasil diambil"`
	Data       any    `json:"data"`
	Pagination struct {
		Total  int64 `json:"total" example:"15"`
		Limit  int   `json:"limit" example:"10"`
		Offset int   `json:"offset" example:"0"`
	} `json:"pagination"`
}

type DashboardRecentTransactionsSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Message    string `json:"message" example:"Recent transactions berhasil diambil"`
	Data       any    `json:"data"`
	Pagination struct {
		Total  int64 `json:"total" example:"25"`
		Limit  int   `json:"limit" example:"10"`
		Offset int   `json:"offset" example:"0"`
	} `json:"pagination"`
}

type DashboardErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Terjadi kesalahan saat mengambil dashboard data"`
}

// GetSummary godoc
// @Summary Get dashboard summary
// @Description Retrieve inventory and transaction summary statistics for the dashboard.
// @Tags Dashboard
// @Security BearerAuth
// @Produce json
// @Success 200 {object} DashboardSummarySuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} DashboardErrorResponse
// @Router /dashboard/summary [get]
func (h *DashboardHandler) GetSummary(c *gin.Context) {
	summary, err := h.dashboardService.GetSummary(
		c.Request.Context(),
	)
	if err != nil {
		log.Printf("ERROR GetSummary Dashboard: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil dashboard summary",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Dashboard summary berhasil diambil",
		summary,
	)
}

// GetLowStock godoc
// @Summary Get low stock products
// @Description Retrieve products whose inventory quantity is below their minimum stock threshold. Supports pagination and optional search.
// @Tags Dashboard
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Param search query string false "Search low stock products"
// @Success 200 {object} DashboardLowStockSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} DashboardErrorResponse
// @Router /dashboard/low-stock [get]
func (h *DashboardHandler) GetLowStock(c *gin.Context) {
	limit, offset, search := parsePagination(c)

	products, total, err := h.dashboardService.GetLowStock(
		c.Request.Context(),
		limit,
		offset,
		search,
	)
	if err != nil {
		log.Printf("ERROR GetLowStock Dashboard: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil low stock products",
		)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Low stock products berhasil diambil",
		"data":    products,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// GetRecentTransactions godoc
// @Summary Get recent transactions
// @Description Retrieve recent inventory transactions with pagination.
// @Tags Dashboard
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Success 200 {object} DashboardRecentTransactionsSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} DashboardErrorResponse
// @Router /dashboard/recent-transactions [get]
func (h *DashboardHandler) GetRecentTransactions(c *gin.Context) {
	limit, offset, _ := parsePagination(c)

	transactions, total, err := h.dashboardService.GetRecentTransactions(
		c.Request.Context(),
		limit,
		offset,
	)
	if err != nil {
		log.Printf("ERROR GetRecentTransactions Dashboard: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil recent transactions",
		)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Recent transactions berhasil diambil",
		"data":    transactions,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

func parsePagination(c *gin.Context) (int, int, string) {
	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil || limit <= 0 {
		limit = 10
	}

	if limit > 100 {
		limit = 100
	}

	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil || page <= 0 {
		page = 1
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		page = 1
	}

	offset := (page - 1) * limit
	search := c.Query("search")

	return limit, offset, search
}
