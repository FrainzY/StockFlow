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

type StockInHandler struct {
	stockInService *service.StockInService
}

func NewStockInHandler(stockInService *service.StockInService) *StockInHandler {
	return &StockInHandler{
		stockInService: stockInService,
	}
}

type createStockInRequest struct {
	DestinationWarehouseID int64               `json:"destination_warehouse_id" binding:"required,gt=0"`
	Reason                 string              `json:"reason"`
	Notes                  string              `json:"notes"`
	Items                  []createStockInItem `json:"items" binding:"required,min=1,dive"`
}

type createStockInItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required"`
}

func (h *StockInHandler) Create(c *gin.Context) {
	var req createStockInRequest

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

	items := make([]repository.StockInItem, 0, len(req.Items))

	for _, item := range req.Items {
		items = append(items, repository.StockInItem{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	transactionID, err := h.stockInService.Create(
		c.Request.Context(),
		service.StockInInput{
			DestinationWarehouseID: req.DestinationWarehouseID,
			CreatedBy:              userID,
			Reason:                 req.Reason,
			Notes:                  req.Notes,
			Items:                  items,
		},
	)

	if err != nil {
		h.handleCreateError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message":        "stock in berhasil dibuat",
		"transaction_id": transactionID,
	})
}

func (h *StockInHandler) GetAll(c *gin.Context) {
	// 1. Read pagination parameters.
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

	// 2. Get stock in history.
	results, total, err := h.stockInService.GetAll(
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

		log.Printf("ERROR GetAll StockIn: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock in",
		})
		return
	}

	// 3. Return paginated response.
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

func (h *StockInHandler) GetByID(c *gin.Context) {
	// 1. Parse transaction ID.
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "ID stock in tidak valid",
		})
		return
	}

	// 2. Get stock in detail.
	detail, err := h.stockInService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		if errors.Is(err, service.ErrStockInNotFound) {
			c.JSON(http.StatusNotFound, gin.H{
				"message": err.Error(),
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock in detail",
		})
		return
	}

	// 3. Return transaction detail.
	c.JSON(http.StatusOK, gin.H{
		"data": detail,
	})
}

func (h *StockInHandler) handleCreateError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrStockInWarehouseRequired),
		errors.Is(err, service.ErrStockInItemsRequired),
		errors.Is(err, service.ErrStockInDuplicateProduct),
		errors.Is(err, service.ErrStockInInvalidQuantity),
		errors.Is(err, service.ErrStockInInvalidQuantityPrecision),
		errors.Is(err, service.ErrStockInInvalidQuantityRange):
		c.JSON(http.StatusBadRequest, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrStockInWarehouseNotFound),
		errors.Is(err, service.ErrStockInProductNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrStockInWarehouseInactive),
		errors.Is(err, service.ErrStockInProductInactive):
		c.JSON(http.StatusUnprocessableEntity, gin.H{
			"message": err.Error(),
		})

	default:
		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat membuat stock in",
		})
	}
}
