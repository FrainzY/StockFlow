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
	SourceWarehouseID      int64                     `json:"source_warehouse_id" binding:"required,gt=0" example:"1"`
	DestinationWarehouseID int64                     `json:"destination_warehouse_id" binding:"required,gt=0" example:"2"`
	Reason                 string                    `json:"reason" example:"Warehouse stock relocation"`
	Notes                  string                    `json:"notes" example:"Transfer stock from Jakarta to Semarang"`
	Items                  []createStockTransferItem `json:"items" binding:"required,min=1,max=100,dive"`
}

type createStockTransferItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0" example:"1"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required" swaggertype:"string" example:"10.50"`
}

type StockTransferCreateSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Stock transfer berhasil dibuat"`
	Data    struct {
		TransactionID int64 `json:"transaction_id" example:"18"`
	} `json:"data"`
}

type StockTransferSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty"`
	Data    any    `json:"data"`
}

type StockTransferListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type StockTransferErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Stok tidak mencukupi"`
}

// Create godoc
// @Summary Create a stock transfer transaction
// @Description Transfer stock between two different warehouses. Each transaction must contain between 1 and 100 items. Duplicate products in the same transaction are not allowed.
// @Tags Stock Transfer
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createStockTransferRequest true "Stock transfer transaction data"
// @Success 201 {object} StockTransferCreateSuccessResponse
// @Failure 400 {object} StockTransferErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} StockTransferErrorResponse
// @Failure 409 {object} StockTransferErrorResponse
// @Failure 422 {object} StockTransferErrorResponse
// @Failure 500 {object} StockTransferErrorResponse
// @Router /stock-transfers [post]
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

// GetAll godoc
// @Summary Get all stock transfer transactions
// @Description Retrieve a paginated list of stock transfer transactions with optional search. Page is normalized to a minimum of 1, and limit is normalized to a range of 1–100.
// @Tags Stock Transfer
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Param search query string false "Search stock transfer transactions"
// @Success 200 {object} StockTransferListSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} StockTransferErrorResponse
// @Router /stock-transfers [get]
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

// GetByID godoc
// @Summary Get stock transfer transaction by ID
// @Description Retrieve stock transfer transaction details, including its items.
// @Tags Stock Transfer
// @Security BearerAuth
// @Produce json
// @Param id path int true "Stock transfer transaction ID"
// @Success 200 {object} StockTransferSuccessResponse
// @Failure 400 {object} StockTransferErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} StockTransferErrorResponse
// @Failure 500 {object} StockTransferErrorResponse
// @Router /stock-transfers/{id} [get]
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
