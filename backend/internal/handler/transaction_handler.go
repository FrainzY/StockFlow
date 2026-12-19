package handler

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type TransactionHandler struct {
	transactionService *service.TransactionService
}

func NewTransactionHandler(
	transactionService *service.TransactionService,
) *TransactionHandler {
	return &TransactionHandler{
		transactionService: transactionService,
	}
}

func (h *TransactionHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil || limit < 1 {
		limit = 10
	}

	if limit > 100 {
		limit = 100
	}

	search := c.Query("search")
	transactionType := c.Query("type")

	if transactionType != "" {
		switch transactionType {
		case "IN", "OUT", "ADJUSTMENT", "TRANSFER":
		default:
			c.JSON(http.StatusBadRequest, gin.H{
				"message": "tipe transaksi tidak valid",
			})
			return
		}
	}

	results, total, err := h.transactionService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
		transactionType,
	)
	if err != nil {
		log.Printf("ERROR GET TRANSACTIONS: %v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "gagal mengambil riwayat transaksi",
		})
		return
	}

	totalPages := int64(0)
	if total > 0 {
		totalPages = (total + int64(limit) - 1) / int64(limit)
	}

	c.JSON(http.StatusOK, gin.H{
		"data": results,
		"pagination": gin.H{
			"page":        page,
			"limit":       limit,
			"total":       total,
			"total_pages": totalPages,
		},
	})
}
