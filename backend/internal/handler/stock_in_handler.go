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
	Items                  []createStockInItem `json:"items" binding:"required,min=1,max=100,dive"`
}

type createStockInItem struct {
	ProductID int64           `json:"product_id" binding:"required,gt=0"`
	Quantity  decimal.Decimal `json:"quantity" binding:"required"`
}

func (h *StockInHandler) Create(c *gin.Context) {
	var req createStockInRequest

	if err := bindJSON(c, &req); err != nil {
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

	respondSuccess(
		c,
		http.StatusCreated,
		"Stock in berhasil dibuat",
		gin.H{
			"transaction_id": transactionID,
		},
	)
}

func (h *StockInHandler) GetAll(c *gin.Context) {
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

	results, total, err := h.stockInService.GetAll(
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

		log.Printf("ERROR GetAll StockIn: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock in",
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

func (h *StockInHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID stock in tidak valid",
		)
		return
	}

	detail, err := h.stockInService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		if errors.Is(err, service.ErrStockInNotFound) {
			respondError(
				c,
				http.StatusNotFound,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetByID StockIn: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil stock in detail",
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

func (h *StockInHandler) handleCreateError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrStockInWarehouseRequired),
		errors.Is(err, service.ErrStockInItemsRequired),
		errors.Is(err, service.ErrStockInItemsLimitExceeded),
		errors.Is(err, service.ErrStockInDuplicateProduct),
		errors.Is(err, service.ErrStockInInvalidQuantity),
		errors.Is(err, service.ErrStockInInvalidQuantityPrecision),
		errors.Is(err, service.ErrStockInInvalidQuantityRange),
		errors.Is(err, service.ErrStockInInvalidCreatedBy):

		respondError(
			c,
			http.StatusBadRequest,
			err.Error(),
		)

	case errors.Is(err, service.ErrStockInWarehouseNotFound),
		errors.Is(err, service.ErrStockInProductNotFound):

		respondError(
			c,
			http.StatusNotFound,
			err.Error(),
		)

	case errors.Is(err, service.ErrStockInWarehouseInactive),
		errors.Is(err, service.ErrStockInProductInactive):

		respondError(
			c,
			http.StatusUnprocessableEntity,
			err.Error(),
		)

	default:
		log.Printf("ERROR Create StockIn: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat membuat stock in",
		)
	}
}
