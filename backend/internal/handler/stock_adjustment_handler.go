package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/shopspring/decimal"

	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/service"
)

type StockAdjustmentHandler struct {
	adjustmentService *service.StockAdjustmentService
}

func NewStockAdjustmentHandler(
	adjustmentService *service.StockAdjustmentService,
) *StockAdjustmentHandler {
	return &StockAdjustmentHandler{
		adjustmentService: adjustmentService,
	}
}

type createStockAdjustmentRequest struct {
	WarehouseID int64                              `json:"warehouse_id"`
	Reason      string                             `json:"reason"`
	Notes       string                             `json:"notes"`
	Items       []createStockAdjustmentItemRequest `json:"items"`
}

type createStockAdjustmentItemRequest struct {
	ProductID      int64           `json:"product_id"`
	ActualQuantity decimal.Decimal `json:"actual_quantity"`
}

func (h *StockAdjustmentHandler) Create(c *gin.Context) {
	var request createStockAdjustmentRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "format request tidak valid",
		})
		return
	}

	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"status":  "error",
			"message": "user tidak terautentikasi",
		})
		return
	}

	items := make([]repository.StockAdjustmentItem, 0, len(request.Items))

	for _, item := range request.Items {
		items = append(items, repository.StockAdjustmentItem{
			ProductID:      item.ProductID,
			ActualQuantity: item.ActualQuantity,
		})
	}

	input := service.StockAdjustmentInput{
		WarehouseID: request.WarehouseID,
		CreatedBy:   userID.(int64),
		Reason:      request.Reason,
		Notes:       request.Notes,
		Items:       items,
	}

	transactionID, err := h.adjustmentService.Create(c.Request.Context(), input)
	if err != nil {
		h.handleCreateError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"status":  "success",
		"message": "stock adjustment berhasil dibuat",
		"data": gin.H{
			"transaction_id": transactionID,
		},
	})
}

func (h *StockAdjustmentHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "page harus berupa angka",
		})
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "limit harus berupa angka",
		})
		return
	}

	search := c.Query("search")

	results, total, err := h.adjustmentService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)

	if err != nil {
		if errors.Is(err, service.ErrInvalidPagination) {
			c.JSON(http.StatusBadRequest, gin.H{
				"message": err.Error(),
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock adjustment",
		})
		return
	}

	totalPages := int64(0)
	if total > 0 {
		totalPages = (total + int64(limit) - 1) / int64(limit)
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   results,
		"pagination": gin.H{
			"page":        page,
			"limit":       limit,
			"total":       total,
			"total_pages": totalPages,
		},
	})
}

func (h *StockAdjustmentHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "id stock adjustment tidak valid",
		})
		return
	}

	detail, err := h.adjustmentService.GetByID(
		c.Request.Context(),
		id,
	)

	if err != nil {
		if errors.Is(err, service.ErrAdjustmentNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"message": err.Error(),
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock adjustment",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   detail,
	})
}

func (h *StockAdjustmentHandler) handleCreateError(
	c *gin.Context,
	err error,
) {
	switch {
	case errors.Is(err, service.ErrAdjustmentWarehouseRequired),
		errors.Is(err, service.ErrAdjustmentReasonRequired),
		errors.Is(err, service.ErrAdjustmentItemsRequired),
		errors.Is(err, service.ErrAdjustmentDuplicateProduct),
		errors.Is(err, service.ErrAdjustmentInvalidQuantity),
		errors.Is(err, service.ErrAdjustmentInvalidQuantityPrecision),
		errors.Is(err, service.ErrAdjustmentInvalidQuantityRange),
		errors.Is(err, service.ErrAdjustmentNoChanges):
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})

	case errors.Is(err, service.ErrAdjustmentWarehouseNotFound),
		errors.Is(err, service.ErrAdjustmentProductNotFound):
		c.JSON(http.StatusNotFound, gin.H{"message": err.Error()})

	case errors.Is(err, service.ErrAdjustmentWarehouseInactive),
		errors.Is(err, service.ErrAdjustmentProductInactive):
		c.JSON(http.StatusUnprocessableEntity, gin.H{"message": err.Error()})

	default:
		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat membuat stock adjustment",
		})
	}
}
