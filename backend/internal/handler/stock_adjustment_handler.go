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
	WarehouseID int64                              `json:"warehouse_id" binding:"required,gt=0"`
	Reason      string                             `json:"reason"`
	Notes       string                             `json:"notes"`
	Items       []createStockAdjustmentItemRequest `json:"items" binding:"required,min=1,max=100,dive"`
}

type createStockAdjustmentItemRequest struct {
	ProductID      int64           `json:"product_id" binding:"required,gt=0"`
	ActualQuantity decimal.Decimal `json:"actual_quantity" binding:"required"`
}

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
