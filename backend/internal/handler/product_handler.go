package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/shopspring/decimal"

	"stockflow/backend/internal/service"
)

type ProductHandler struct {
	productService *service.ProductService
}

func NewProductHandler(productService *service.ProductService) *ProductHandler {
	return &ProductHandler{
		productService: productService,
	}
}

type createProductRequest struct {
	SKU         string          `json:"sku"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	CategoryID  int64           `json:"category_id"`
	UnitID      int64           `json:"unit_id"`
	MinStock    decimal.Decimal `json:"min_stock"`
}

type updateProductRequest struct {
	SKU         string          `json:"sku"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	CategoryID  int64           `json:"category_id"`
	UnitID      int64           `json:"unit_id"`
	MinStock    decimal.Decimal `json:"min_stock"`
}

type updateProductStatusRequest struct {
	IsActive *bool `json:"is_active"`
}

func (h *ProductHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter page tidak valid",
		)
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter limit tidak valid",
		)
		return
	}

	search := c.Query("search")

	products, total, err := h.productService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondPaginated(
		c,
		products,
		page,
		limit,
		total,
	)
}

func (h *ProductHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID produk tidak valid",
		)
		return
	}

	product, err := h.productService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		product,
	)
}

func (h *ProductHandler) Create(c *gin.Context) {
	var req createProductRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	product, err := h.productService.Create(
		c.Request.Context(),
		req.SKU,
		req.Name,
		req.Description,
		req.CategoryID,
		req.UnitID,
		req.MinStock,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Produk berhasil ditambahkan",
		product,
	)
}

func (h *ProductHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID produk tidak valid",
		)
		return
	}

	var req updateProductRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	product, err := h.productService.Update(
		c.Request.Context(),
		id,
		req.SKU,
		req.Name,
		req.Description,
		req.CategoryID,
		req.UnitID,
		req.MinStock,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Produk berhasil diperbarui",
		product,
	)
}

func (h *ProductHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID produk tidak valid",
		)
		return
	}

	var req updateProductStatusRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	if req.IsActive == nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Field is_active wajib diisi",
		)
		return
	}

	product, err := h.productService.UpdateStatus(
		c.Request.Context(),
		id,
		*req.IsActive,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Status produk berhasil diperbarui",
		product,
	)
}

func (h *ProductHandler) handleError(c *gin.Context, err error) {
	statusCode := http.StatusInternalServerError
	message := "Terjadi kesalahan pada server"

	switch {
	case errors.Is(err, service.ErrProductNotFound):
		statusCode = http.StatusNotFound
		message = err.Error()

	case errors.Is(err, service.ErrProductSKUEmpty),
		errors.Is(err, service.ErrProductSKUTOOlong),
		errors.Is(err, service.ErrProductDuplicateSKU),
		errors.Is(err, service.ErrProductNameEmpty),
		errors.Is(err, service.ErrProductNameTooLong),
		errors.Is(err, service.ErrProductCategoryRequired),
		errors.Is(err, service.ErrProductCategoryNotFound),
		errors.Is(err, service.ErrProductCategoryInactive),
		errors.Is(err, service.ErrProductUnitRequired),
		errors.Is(err, service.ErrProductUnitNotFound),
		errors.Is(err, service.ErrProductUnitInactive),
		errors.Is(err, service.ErrProductInvalidMinStock),
		errors.Is(err, service.ErrProductInvalidMinStockPrecision),
		errors.Is(err, service.ErrProductInvalidMinStockRange),
		errors.Is(err, service.ErrInvalidPagination):
		statusCode = http.StatusBadRequest
		message = err.Error()

	default:
		log.Printf("ERROR ProductHandler: %+v", err)
	}

	respondError(
		c,
		statusCode,
		message,
	)
}
