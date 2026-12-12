package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/shopspring/decimal"

	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/service"
)

type StockOutHandler struct {
	stockOutService *service.StockOutService
}

func NewStockOutHandler(stockOutService *service.StockOutService) *StockOutHandler {
	return &StockOutHandler{
		stockOutService: stockOutService,
	}
}

type createStockOutRequest struct {
	SourceWarehouseID int64                `json:"source_warehouse_id" binding:"required,gt=0"`
	Reason            string               `json:"reason"`
	Notes             string               `json:"notes"`
	Items             []createStockOutItem `json:"items" binding:"required,min=1,dive"`
}

type createStockOutItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required"`
}

func (h *StockOutHandler) Create(c *gin.Context) {
	var req createStockOutRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "format request tidak valid",
			"error":   err.Error(),
		})
		return
	}

	userIDValue, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"message": "user tidak terautentikasi",
		})
		return
	}

	userID, ok := userIDValue.(int64)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"message": "identitas user tidak valid",
		})
		return
	}

	items := make([]repository.StockOutItem, 0, len(req.Items))

	for _, item := range req.Items {
		items = append(items, repository.StockOutItem{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	transactionID, err := h.stockOutService.Create(
		c.Request.Context(),
		service.StockOutInput{
			SourceWarehouseID: req.SourceWarehouseID,
			CreatedBy:         userID,
			Reason:            req.Reason,
			Notes:             req.Notes,
			Items:             items,
		},
	)

	if err != nil {
		h.handleCreateError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message":        "stock out berhasil dibuat",
		"transaction_id": transactionID,
	})
}

func (h *StockOutHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "parameter page harus berupa angka",
		})
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "parameter limit harus berupa angka",
		})
		return
	}

	search := c.Query("search")

	results, total, err := h.stockOutService.GetAll(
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

		log.Printf("ERROR GetAll StockOut: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock out",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": results,
		"pagination": gin.H{
			"page":        page,
			"limit":       limit,
			"total":       total,
			"total_pages": (total + int64(limit) - 1) / int64(limit),
		},
	})
}

func (h *StockOutHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "ID stock out tidak valid",
		})
		return
	}

	detail, err := h.stockOutService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		if errors.Is(err, service.ErrStockOutNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"message": err.Error(),
			})
			return
		}

		log.Printf("ERROR GetByID StockOut: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock out detail",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": detail,
	})
}

func (h *StockOutHandler) handleCreateError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrStockOutWarehouseRequired),
		errors.Is(err, service.ErrStockOutItemsRequired),
		errors.Is(err, service.ErrStockOutDuplicateProduct),
		errors.Is(err, service.ErrStockOutInvalidQuantity),
		errors.Is(err, service.ErrStockOutInvalidQuantityPrecision),
		errors.Is(err, service.ErrStockOutInvalidQuantityRange):
		c.JSON(http.StatusBadRequest, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrStockOutWarehouseNotFound),
		errors.Is(err, service.ErrStockOutProductNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrStockOutWarehouseInactive),
		errors.Is(err, service.ErrStockOutProductInactive),
		errors.Is(err, service.ErrStockOutInsufficientStock):
		c.JSON(http.StatusUnprocessableEntity, gin.H{
			"message": err.Error(),
		})

	default:
		log.Printf("ERROR Create StockOut: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat membuat stock out",
		})
	}
}
