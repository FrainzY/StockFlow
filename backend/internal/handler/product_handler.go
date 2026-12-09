package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"

	"github.com/shopspring/decimal"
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
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Parameter page tidak valid",
		})
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Parameter limit tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   products,
		"meta": gin.H{
			"page":  page,
			"limit": limit,
			"total": total,
		},
	})
}

func (h *ProductHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID produk tidak valid",
		})
		return
	}

	product, err := h.productService.GetByID(c.Request.Context(), id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   product,
	})
}

func (h *ProductHandler) Create(c *gin.Context) {
	var req createProductRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusCreated, gin.H{
		"status":  "success",
		"message": "Produk berhasil ditambahkan",
		"data":    product,
	})
}

func (h *ProductHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID produk tidak valid",
		})
		return
	}

	var req updateProductRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Produk berhasil diperbarui",
		"data":    product,
	})
}

func (h *ProductHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID produk tidak valid",
		})
		return
	}

	var req updateProductStatusRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
		return
	}

	if req.IsActive == nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Field is_active wajib diisi",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Status produk berhasil diperbarui",
		"data":    product,
	})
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
	}

	c.JSON(statusCode, gin.H{
		"status":  "error",
		"message": message,
	})
}
