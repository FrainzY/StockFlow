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
	WarehouseID int64                              `json:"warehouse_id" binding:"required,gt=0" example:"1"`
	Reason      string                             `json:"reason" example:"Physical stock count"`
	Notes       string                             `json:"notes" example:"Stock discrepancy found during monthly audit"`
	Items       []createStockAdjustmentItemRequest `json:"items" binding:"required,min=1,max=100,dive"`
}

type createStockAdjustmentItemRequest struct {
	ProductID      int64           `json:"product_id" binding:"required,gt=0" example:"1"`
	ActualQuantity decimal.Decimal `json:"actual_quantity" binding:"required" swaggertype:"string" example:"12.50"`
}

type StockAdjustmentCreateSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Stock adjustment berhasil dibuat"`
	Data    struct {
		TransactionID int64 `json:"transaction_id" example:"17"`
	} `json:"data"`
}

type StockAdjustmentSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty"`
	Data    any    `json:"data"`
}

type StockAdjustmentListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type StockAdjustmentErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Jumlah stok aktual tidak mengalami perubahan"`
}

// Create godoc
// @Summary Create a stock adjustment transaction
// @Description Record a stock adjustment based on the actual physical quantity in a warehouse. Each transaction must contain between 1 and 100 items. Duplicate products in the same transaction are not allowed.
// @Tags Stock Adjustment
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createStockAdjustmentRequest true "Stock adjustment transaction data"
// @Success 201 {object} StockAdjustmentCreateSuccessResponse
// @Failure 400 {object} StockAdjustmentErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} StockAdjustmentErrorResponse
// @Failure 422 {object} StockAdjustmentErrorResponse
// @Failure 500 {object} StockAdjustmentErrorResponse
// @Router /stock-adjustments [post]
func (h *StockAdjustmentHandler) Create(c *gin.Context) {
	var request createStockAdjustmentRequest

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

	items := make([]repository.StockAdjustmentItem, 0, len(request.Items))

	for _, item := range request.Items {
		items = append(items, repository.StockAdjustmentItem{
			ProductID:      item.ProductID,
			ActualQuantity: item.ActualQuantity,
		})
	}

	input := service.StockAdjustmentInput{
		WarehouseID: request.WarehouseID,
		CreatedBy:   userID,
		Reason:      request.Reason,
		Notes:       request.Notes,
		Items:       items,
	}

	transactionID, err := h.adjustmentService.Create(
		c.Request.Context(),
		input,
	)
	if err != nil {
		h.handleCreateError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Stock adjustment berhasil dibuat",
		gin.H{
			"transaction_id": transactionID,
		},
	)
}

// GetAll godoc
// @Summary Get all stock adjustment transactions
// @Description Retrieve a paginated list of stock adjustment transactions with optional search.
// @Tags Stock Adjustment
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1)
// @Param search query string false "Search stock adjustment transactions"
// @Success 200 {object} StockAdjustmentListSuccessResponse
// @Failure 400 {object} StockAdjustmentErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} StockAdjustmentErrorResponse
// @Router /stock-adjustments [get]
func (h *StockAdjustmentHandler) GetAll(c *gin.Context) {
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

	search := c.Query("search")

	results, total, err := h.adjustmentService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)
	if err != nil {
		if errors.Is(err, service.ErrInvalidPagination) {
			respondError(
				c,
				http.StatusBadRequest,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetAll StockAdjustment: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock adjustment",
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
// @Summary Get stock adjustment transaction by ID
// @Description Retrieve stock adjustment transaction details, including its items.
// @Tags Stock Adjustment
// @Security BearerAuth
// @Produce json
// @Param id path int true "Stock adjustment transaction ID"
// @Success 200 {object} StockAdjustmentSuccessResponse
// @Failure 400 {object} StockAdjustmentErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} StockAdjustmentErrorResponse
// @Failure 500 {object} StockAdjustmentErrorResponse
// @Router /stock-adjustments/{id} [get]
func (h *StockAdjustmentHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID stock adjustment tidak valid",
		)
		return
	}

	detail, err := h.adjustmentService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		if errors.Is(err, service.ErrAdjustmentNotFound) {
			respondError(
				c,
				http.StatusNotFound,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetByID StockAdjustment: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock adjustment",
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

func (h *StockAdjustmentHandler) handleCreateError(
	c *gin.Context,
	err error,
) {
	switch {
	case errors.Is(err, service.ErrAdjustmentWarehouseRequired),
		errors.Is(err, service.ErrAdjustmentInvalidCreatedBy),
		errors.Is(err, service.ErrAdjustmentReasonRequired),
		errors.Is(err, service.ErrAdjustmentItemsRequired),
		errors.Is(err, service.ErrAdjustmentDuplicateProduct),
		errors.Is(err, service.ErrAdjustmentInvalidQuantity),
		errors.Is(err, service.ErrAdjustmentInvalidQuantityPrecision),
		errors.Is(err, service.ErrAdjustmentInvalidQuantityRange),
		errors.Is(err, service.ErrAdjustmentNoChanges):

		respondError(
			c,
			http.StatusBadRequest,
			err.Error(),
		)

	case errors.Is(err, service.ErrAdjustmentWarehouseNotFound),
		errors.Is(err, service.ErrAdjustmentProductNotFound):

		respondError(
			c,
			http.StatusNotFound,
			err.Error(),
		)

	case errors.Is(err, service.ErrAdjustmentWarehouseInactive),
		errors.Is(err, service.ErrAdjustmentProductInactive):

		respondError(
			c,
			http.StatusUnprocessableEntity,
			err.Error(),
		)

	default:
		log.Printf("ERROR Create StockAdjustment: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat membuat stock adjustment",
		)
	}
}
