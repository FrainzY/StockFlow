package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"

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
	transactionType := strings.ToUpper(
		strings.TrimSpace(c.Query("type")),
	)

	if transactionType != "" {
		switch transactionType {
		case "IN", "OUT", "ADJUSTMENT", "TRANSFER":
		default:
			respondError(
				c,
				http.StatusBadRequest,
				"Tipe transaksi tidak valid",
			)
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
		if errors.Is(err, service.ErrTransactionInvalidPagination) {
			respondError(
				c,
				http.StatusBadRequest,
				"Pagination tidak valid",
			)
			return
		}

		log.Printf("ERROR GetAll Transactions: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Gagal mengambil riwayat transaksi",
		)
		return
	}

	respondPaginated(
		c,
		results,
		page,
		limit,
		total,
	)
}
