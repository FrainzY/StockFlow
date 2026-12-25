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

type createCategoryRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type updateCategoryRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type updateCategoryStatusRequest struct {
	IsActive *bool `json:"is_active"`
}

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
