package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type CategoryHandler struct {
	categoryService *service.CategoryService
}

func NewCategoryHandler(
	categoryService *service.CategoryService,
) *CategoryHandler {
	return &CategoryHandler{
		categoryService: categoryService,
	}
}

// Request DTOs

type createCategoryRequest struct {
	Name        string `json:"name" example:"Electronics"`
	Description string `json:"description" example:"Electronic products and accessories"`
}

type updateCategoryRequest struct {
	Name        string `json:"name" example:"Computer Accessories"`
	Description string `json:"description" example:"Computer accessories and peripherals"`
}

type updateCategoryStatusRequest struct {
	IsActive *bool `json:"is_active" example:"true"`
}

// Swagger Response DTOs

// CategorySuccessResponse represents a successful category response.
type CategorySuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty" example:"Kategori berhasil dibuat"`
	Data    any    `json:"data"`
}

// CategoryListSuccessResponse represents a paginated category response.
type CategoryListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

// CategoryErrorResponse represents a category API error.
type CategoryErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Kategori tidak ditemukan"`
}

// GetAll godoc
// @Summary Get all categories
// @Description Retrieve a paginated list of categories with optional search.
// @Tags Categories
// @Produce json
// @Security BearerAuth
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Param search query string false "Search categories by name or description"
// @Success 200 {object} CategoryListSuccessResponse
// @Failure 400 {object} CategoryErrorResponse
// @Failure 401 {object} CategoryErrorResponse
// @Failure 500 {object} CategoryErrorResponse
// @Router /categories [get]
func (h *CategoryHandler) GetAll(c *gin.Context) {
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

	categories, total, err := h.categoryService.GetAll(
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
		categories,
		page,
		limit,
		total,
	)
}

// GetByID godoc
// @Summary Get category by ID
// @Description Retrieve detailed information about a category by its ID.
// @Tags Categories
// @Produce json
// @Security BearerAuth
// @Param id path int true "Category ID" minimum(1)
// @Success 200 {object} CategorySuccessResponse
// @Failure 400 {object} CategoryErrorResponse
// @Failure 401 {object} CategoryErrorResponse
// @Failure 404 {object} CategoryErrorResponse
// @Failure 500 {object} CategoryErrorResponse
// @Router /categories/{id} [get]
func (h *CategoryHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID kategori tidak valid",
		)
		return
	}

	category, err := h.categoryService.GetByID(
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
		category,
	)
}

// Create godoc
// @Summary Create category
// @Description Create a new product category.
// @Tags Categories
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body createCategoryRequest true "Category information"
// @Success 201 {object} CategorySuccessResponse
// @Failure 400 {object} CategoryErrorResponse
// @Failure 401 {object} CategoryErrorResponse
// @Failure 403 {object} CategoryErrorResponse
// @Failure 500 {object} CategoryErrorResponse
// @Router /categories [post]
func (h *CategoryHandler) Create(c *gin.Context) {
	var request createCategoryRequest

	if err := bindJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	category, err := h.categoryService.Create(
		c.Request.Context(),
		request.Name,
		request.Description,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Kategori berhasil dibuat",
		category,
	)
}

// Update godoc
// @Summary Update category
// @Description Update an existing category's name and description.
// @Tags Categories
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path int true "Category ID" minimum(1)
// @Param request body updateCategoryRequest true "Updated category information"
// @Success 200 {object} CategorySuccessResponse
// @Failure 400 {object} CategoryErrorResponse
// @Failure 401 {object} CategoryErrorResponse
// @Failure 403 {object} CategoryErrorResponse
// @Failure 404 {object} CategoryErrorResponse
// @Failure 500 {object} CategoryErrorResponse
// @Router /categories/{id} [put]
func (h *CategoryHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID kategori tidak valid",
		)
		return
	}

	var request updateCategoryRequest

	if err := bindJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	category, err := h.categoryService.Update(
		c.Request.Context(),
		id,
		request.Name,
		request.Description,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Kategori berhasil diperbarui",
		category,
	)
}

// UpdateStatus godoc
// @Summary Update category status
// @Description Activate or deactivate an existing category.
// @Tags Categories
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path int true "Category ID" minimum(1)
// @Param request body updateCategoryStatusRequest true "Category status"
// @Success 200 {object} CategorySuccessResponse
// @Failure 400 {object} CategoryErrorResponse
// @Failure 401 {object} CategoryErrorResponse
// @Failure 403 {object} CategoryErrorResponse
// @Failure 404 {object} CategoryErrorResponse
// @Failure 500 {object} CategoryErrorResponse
// @Router /categories/{id}/status [patch]
func (h *CategoryHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID kategori tidak valid",
		)
		return
	}

	var request updateCategoryStatusRequest

	if err := bindJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	if request.IsActive == nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Field is_active wajib diisi",
		)
		return
	}

	category, err := h.categoryService.UpdateStatus(
		c.Request.Context(),
		id,
		*request.IsActive,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Status kategori berhasil diperbarui",
		category,
	)
}

func (h *CategoryHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrCategoryNotFound):
		respondError(
			c,
			http.StatusNotFound,
			err.Error(),
		)

	case errors.Is(err, service.ErrCategoryNameEmpty),
		errors.Is(err, service.ErrCategoryNameTooLong),
		errors.Is(err, service.ErrCategoryDuplicate),
		errors.Is(err, service.ErrInvalidPagination):

		respondError(
			c,
			http.StatusBadRequest,
			err.Error(),
		)

	default:
		log.Printf("ERROR CategoryHandler: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
	}
}
