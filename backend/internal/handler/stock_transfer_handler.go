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
	Items                  []createStockTransferItem `json:"items" binding:"required,min=1,max=100,dive"`
}

type createStockTransferItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required"`
}

func (h *StockTransferHandler) Create(c *gin.Context) {
	var request createStockTransferRequest

	if err := bindJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	userIDValue, exists := c.Get("user_id")
	if !exists {
		respondError(
			c,
			http.StatusUnauthorized,
			"User tidak terautentikasi",
		)
		return
	}

	userID, ok := userIDValue.(int64)
	if !ok || userID <= 0 {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas user tidak valid",
		)
		return
	}

	items := make([]repository.StockTransferItem, 0, len(request.Items))

	for _, item := range request.Items {
		items = append(items, repository.StockTransferItem{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	transactionID, err := h.stockTransferService.Create(
		c.Request.Context(),
		service.CreateStockTransferInput{
			SourceWarehouseID:      request.SourceWarehouseID,
			DestinationWarehouseID: request.DestinationWarehouseID,
			CreatedBy:              userID,
			Reason:                 request.Reason,
			Notes:                  request.Notes,
			Items:                  items,
		},
	)
	if err != nil {
		h.handleCreateError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Stock transfer berhasil dibuat",
		gin.H{
			"transaction_id": transactionID,
		},
	)
}

func (h *StockTransferHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter page harus berupa angka",
		)
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter limit harus berupa angka",
		)
		return
	}

	if page < 1 {
		page = 1
	}

	if limit < 1 {
		limit = 10
	}

	if limit > 100 {
		limit = 100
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

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock transfer",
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

func (h *StockTransferHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID stock transfer tidak valid",
		)
		return
	}

	detail, err := h.stockTransferService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		log.Printf("ERROR GetByID StockTransfer: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock transfer",
		)
		return
	}

	if detail == nil {
		respondError(
			c,
			http.StatusNotFound,
			"Stock transfer tidak ditemukan",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		detail,
	)
}

func (h *StockTransferHandler) handleCreateError(
	c *gin.Context,
	err error,
) {
	switch {
	case errors.Is(err, service.ErrTransferWarehouseRequired),
		errors.Is(err, service.ErrTransferSameWarehouse),
		errors.Is(err, service.ErrTransferItemsRequired),
		errors.Is(err, service.ErrTransferDuplicateProduct),
		errors.Is(err, service.ErrTransferInvalidQuantity),
		errors.Is(err, service.ErrTransferDecimalPrecision),
		errors.Is(err, service.ErrTransferQuantityOverflow):

		respondError(
			c,
			http.StatusBadRequest,
			err.Error(),
		)

	case errors.Is(err, service.ErrTransferWarehouseNotFound),
		errors.Is(err, service.ErrTransferProductNotFound):

		respondError(
			c,
			http.StatusNotFound,
			err.Error(),
		)

	case errors.Is(err, service.ErrTransferInsufficientStock):

		respondError(
			c,
			http.StatusConflict,
			err.Error(),
		)

	case errors.Is(err, service.ErrTransferWarehouseInactive),
		errors.Is(err, service.ErrTransferProductInactive):

		respondError(
			c,
			http.StatusUnprocessableEntity,
			err.Error(),
		)

	default:
		log.Printf("ERROR Create StockTransfer: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat membuat stock transfer",
		)
	}
}
