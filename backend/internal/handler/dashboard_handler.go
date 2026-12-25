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
