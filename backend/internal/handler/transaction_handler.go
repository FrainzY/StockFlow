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

type TransactionListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"50"`
		TotalPages int64 `json:"total_pages" example:"5"`
	} `json:"pagination"`
}

type TransactionErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Tipe transaksi tidak valid"`
}

// GetAll godoc
// @Summary Get transaction history
// @Description Retrieve a paginated list of inventory transactions. Supports searching and filtering by transaction type.
// @Tags Transactions
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Param search query string false "Search transaction history"
// @Param type query string false "Filter by transaction type" Enums(IN, OUT, ADJUSTMENT, TRANSFER)
// @Success 200 {object} TransactionListSuccessResponse
// @Failure 400 {object} TransactionErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} TransactionErrorResponse
// @Router /transactions [get]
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
