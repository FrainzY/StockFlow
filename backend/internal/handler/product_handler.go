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
	SKU         string          `json:"sku" example:"ELEC-001"`
	Name        string          `json:"name" example:"Wireless Mouse"`
	Description string          `json:"description" example:"Wireless mouse 2.4GHz"`
	CategoryID  int64           `json:"category_id" example:"1"`
	UnitID      int64           `json:"unit_id" example:"1"`
	MinStock    decimal.Decimal `json:"min_stock" swaggertype:"string" example:"10.00"`
}

type updateProductRequest struct {
	SKU         string          `json:"sku" example:"ELEC-001"`
	Name        string          `json:"name" example:"Wireless Mouse"`
	Description string          `json:"description" example:"Wireless mouse 2.4GHz"`
	CategoryID  int64           `json:"category_id" example:"1"`
	UnitID      int64           `json:"unit_id" example:"1"`
	MinStock    decimal.Decimal `json:"min_stock" swaggertype:"string" example:"10.00"`
}

type updateProductStatusRequest struct {
	IsActive *bool `json:"is_active" example:"true"`
}

type ProductSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty" example:"Produk berhasil ditambahkan"`
	Data    any    `json:"data"`
}

type ProductListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type ProductErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Produk tidak ditemukan"`
}

// GetAll godoc
// @Summary Get all products
// @Description Retrieve a paginated list of products with optional search.
// @Tags Products
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1)
// @Param search query string false "Search by product SKU or name"
// @Success 200 {object} ProductListSuccessResponse
// @Failure 400 {object} ProductErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} ProductErrorResponse
// @Router /products [get]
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

// GetByID godoc
// @Summary Get product by ID
// @Description Retrieve product details by its ID.
// @Tags Products
// @Security BearerAuth
// @Produce json
// @Param id path int true "Product ID"
// @Success 200 {object} ProductSuccessResponse
// @Failure 400 {object} ProductErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} ProductErrorResponse
// @Failure 500 {object} ProductErrorResponse
// @Router /products/{id} [get]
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

// Create godoc
// @Summary Create a product
// @Description Create a new product with category, unit, and minimum stock information.
// @Tags Products
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createProductRequest true "Product data"
// @Success 201 {object} ProductSuccessResponse
// @Failure 400 {object} ProductErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} ProductErrorResponse
// @Router /products [post]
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

// Update godoc
// @Summary Update a product
// @Description Update an existing product.
// @Tags Products
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Product ID"
// @Param request body updateProductRequest true "Updated product data"
// @Success 200 {object} ProductSuccessResponse
// @Failure 400 {object} ProductErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} ProductErrorResponse
// @Failure 500 {object} ProductErrorResponse
// @Router /products/{id} [put]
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

// UpdateStatus godoc
// @Summary Update product status
// @Description Activate or deactivate a product.
// @Tags Products
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Product ID"
// @Param request body updateProductStatusRequest true "Product status"
// @Success 200 {object} ProductSuccessResponse
// @Failure 400 {object} ProductErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} ProductErrorResponse
// @Failure 500 {object} ProductErrorResponse
// @Router /products/{id}/status [patch]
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
