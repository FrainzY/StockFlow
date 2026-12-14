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

type StockTransferHandler struct {
	stockTransferService *service.StockTransferService
}

func NewStockTransferHandler(
	stockTransferService *service.StockTransferService,
) *StockTransferHandler {
	return &StockTransferHandler{
		stockTransferService: stockTransferService,
	}
}

type createStockTransferRequest struct {
	SourceWarehouseID      int64                     `json:"source_warehouse_id" binding:"required,gt=0"`
	DestinationWarehouseID int64                     `json:"destination_warehouse_id" binding:"required,gt=0"`
	Reason                 string                    `json:"reason"`
	Notes                  string                    `json:"notes"`
	Items                  []createStockTransferItem `json:"items" binding:"required,min=1,dive"`
}

type createStockTransferItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required"`
}

func (h *StockTransferHandler) Create(c *gin.Context) {
	var req createStockTransferRequest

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

	items := make([]repository.StockTransferItem, 0, len(req.Items))

	for _, item := range req.Items {
		items = append(items, repository.StockTransferItem{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	transactionID, err := h.stockTransferService.Create(
		c.Request.Context(),
		service.CreateStockTransferInput{
			SourceWarehouseID:      req.SourceWarehouseID,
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
		"message":        "stock transfer berhasil dibuat",
		"transaction_id": transactionID,
	})
}

func (h *StockTransferHandler) GetAll(c *gin.Context) {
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

	results, total, err := h.stockTransferService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)
	if err != nil {
		log.Printf("ERROR GetAll StockTransfer: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock transfer",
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

func (h *StockTransferHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "ID stock transfer tidak valid",
		})
		return
	}

	detail, err := h.stockTransferService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		log.Printf("ERROR GetByID StockTransfer: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat mengambil stock transfer detail",
		})
		return
	}

	if detail == nil {
		c.JSON(http.StatusNotFound, gin.H{
			"message": "stock transfer tidak ditemukan",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": detail,
	})
}

func (h *StockTransferHandler) handleCreateError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrTransferWarehouseRequired),
		errors.Is(err, service.ErrTransferSameWarehouse),
		errors.Is(err, service.ErrTransferItemsRequired),
		errors.Is(err, service.ErrTransferDuplicateProduct),
		errors.Is(err, service.ErrTransferInvalidQuantity),
		errors.Is(err, service.ErrTransferDecimalPrecision),
		errors.Is(err, service.ErrTransferQuantityOverflow):
		c.JSON(http.StatusBadRequest, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrTransferWarehouseNotFound),
		errors.Is(err, service.ErrTransferProductNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrTransferWarehouseInactive),
		errors.Is(err, service.ErrTransferProductInactive),
		errors.Is(err, service.ErrTransferInsufficientStock):
		c.JSON(http.StatusUnprocessableEntity, gin.H{
			"message": err.Error(),
		})

	default:
		log.Printf("ERROR Create StockTransfer: %+v", err)

		c.JSON(http.StatusInternalServerError, gin.H{
			"message": "terjadi kesalahan saat membuat stock transfer",
		})
	}
}
