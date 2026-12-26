package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type WarehouseHandler struct {
	warehouseService *service.WarehouseService
}

func NewWarehouseHandler(
	warehouseService *service.WarehouseService,
) *WarehouseHandler {
	return &WarehouseHandler{
		warehouseService: warehouseService,
	}
}

type createWarehouseRequest struct {
	Code     string `json:"code" example:"WH-JKT"`
	Name     string `json:"name" example:"Jakarta Warehouse"`
	Location string `json:"location" example:"Jakarta, Indonesia"`
}

type updateWarehouseRequest struct {
	Code     string `json:"code" example:"WH-SMG"`
	Name     string `json:"name" example:"Semarang Warehouse"`
	Location string `json:"location" example:"Semarang, Indonesia"`
}

type updateWarehouseStatusRequest struct {
	IsActive *bool `json:"is_active" example:"true"`
}

type WarehouseSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty" example:"Warehouse berhasil dibuat"`
	Data    any    `json:"data"`
}

type WarehouseListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type WarehouseErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Warehouse tidak ditemukan"`
}

// GetAll godoc
// @Summary Get all warehouses
// @Description Retrieve a paginated list of warehouses with optional search.
// @Tags Warehouses
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1)
// @Param search query string false "Search by warehouse code, name, or location"
// @Success 200 {object} WarehouseListSuccessResponse
// @Failure 400 {object} WarehouseErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} WarehouseErrorResponse
// @Router /warehouses [get]
func (h *WarehouseHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Page harus berupa angka")
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Limit harus berupa angka")
		return
	}

	search := c.Query("search")

	warehouses, total, err := h.warehouseService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondPaginated(c, warehouses, page, limit, total)
}

// GetByID godoc
// @Summary Get warehouse by ID
// @Description Retrieve warehouse details by its ID.
// @Tags Warehouses
// @Security BearerAuth
// @Produce json
// @Param id path int true "Warehouse ID"
// @Success 200 {object} WarehouseSuccessResponse
// @Failure 400 {object} WarehouseErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} WarehouseErrorResponse
// @Failure 500 {object} WarehouseErrorResponse
// @Router /warehouses/{id} [get]
func (h *WarehouseHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID warehouse tidak valid")
		return
	}

	warehouse, err := h.warehouseService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(c, http.StatusOK, "", warehouse)
}

// Create godoc
// @Summary Create a warehouse
// @Description Create a new warehouse.
// @Tags Warehouses
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createWarehouseRequest true "Warehouse data"
// @Success 201 {object} WarehouseSuccessResponse
// @Failure 400 {object} WarehouseErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} WarehouseErrorResponse
// @Router /warehouses [post]
func (h *WarehouseHandler) Create(c *gin.Context) {
	var req createWarehouseRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(c, http.StatusBadRequest, "Format request tidak valid")
		return
	}

	warehouse, err := h.warehouseService.Create(
		c.Request.Context(),
		req.Code,
		req.Name,
		req.Location,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Warehouse berhasil dibuat",
		warehouse,
	)
}

// Update godoc
// @Summary Update a warehouse
// @Description Update an existing warehouse.
// @Tags Warehouses
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Warehouse ID"
// @Param request body updateWarehouseRequest true "Updated warehouse data"
// @Success 200 {object} WarehouseSuccessResponse
// @Failure 400 {object} WarehouseErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} WarehouseErrorResponse
// @Failure 500 {object} WarehouseErrorResponse
// @Router /warehouses/{id} [put]
func (h *WarehouseHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID warehouse tidak valid")
		return
	}

	var req updateWarehouseRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(c, http.StatusBadRequest, "Format request tidak valid")
		return
	}

	warehouse, err := h.warehouseService.Update(
		c.Request.Context(),
		id,
		req.Code,
		req.Name,
		req.Location,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Warehouse berhasil diperbarui",
		warehouse,
	)
}

// UpdateStatus godoc
// @Summary Update warehouse status
// @Description Activate or deactivate a warehouse.
// @Tags Warehouses
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Warehouse ID"
// @Param request body updateWarehouseStatusRequest true "Warehouse status"
// @Success 200 {object} WarehouseSuccessResponse
// @Failure 400 {object} WarehouseErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} WarehouseErrorResponse
// @Failure 500 {object} WarehouseErrorResponse
// @Router /warehouses/{id}/status [patch]
func (h *WarehouseHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID warehouse tidak valid")
		return
	}

	var req updateWarehouseStatusRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(c, http.StatusBadRequest, "Format request tidak valid")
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

	warehouse, err := h.warehouseService.UpdateStatus(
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
		"Status warehouse berhasil diperbarui",
		warehouse,
	)
}

func (h *WarehouseHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrWarehouseNotFound):
		respondError(c, http.StatusNotFound, err.Error())

	case errors.Is(err, service.ErrWarehouseCodeEmpty),
		errors.Is(err, service.ErrWarehouseCodeTooLong),
		errors.Is(err, service.ErrWarehouseNameEmpty),
		errors.Is(err, service.ErrWarehouseNameTooLong),
		errors.Is(err, service.ErrWarehouseLocationTooLong),
		errors.Is(err, service.ErrWarehouseDuplicateCode),
		errors.Is(err, service.ErrInvalidPagination):
		respondError(c, http.StatusBadRequest, err.Error())

	default:
		log.Printf("ERROR WarehouseHandler: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
	}
}
