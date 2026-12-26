package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type UnitHandler struct {
	unitService *service.UnitService
}

func NewUnitHandler(unitService *service.UnitService) *UnitHandler {
	return &UnitHandler{
		unitService: unitService,
	}
}

type createUnitRequest struct {
	Name   string `json:"name" example:"Kilogram"`
	Symbol string `json:"symbol" example:"kg"`
}

type updateUnitRequest struct {
	Name   string `json:"name" example:"Gram"`
	Symbol string `json:"symbol" example:"g"`
}

type updateUnitStatusRequest struct {
	IsActive *bool `json:"is_active" example:"true"`
}

type UnitSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty" example:"Satuan berhasil dibuat"`
	Data    any    `json:"data"`
}

type UnitListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type UnitErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Satuan tidak ditemukan"`
}

// GetAll godoc
// @Summary Get all units
// @Description Retrieve a paginated list of units.
// @Tags Units
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1)
// @Success 200 {object} UnitListSuccessResponse
// @Failure 400 {object} UnitErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} UnitErrorResponse
// @Router /units [get]
func (h *UnitHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Parameter page tidak valid")
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Parameter limit tidak valid")
		return
	}

	units, total, err := h.unitService.GetAll(
		c.Request.Context(),
		page,
		limit,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondPaginated(c, units, page, limit, total)
}

// GetByID godoc
// @Summary Get unit by ID
// @Description Retrieve unit details by its ID.
// @Tags Units
// @Security BearerAuth
// @Produce json
// @Param id path int true "Unit ID"
// @Success 200 {object} UnitSuccessResponse
// @Failure 400 {object} UnitErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} UnitErrorResponse
// @Failure 500 {object} UnitErrorResponse
// @Router /units/{id} [get]
func (h *UnitHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID satuan tidak valid")
		return
	}

	unit, err := h.unitService.GetByID(c.Request.Context(), id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(c, http.StatusOK, "", unit)
}

// Create godoc
// @Summary Create a unit
// @Description Create a new unit of measurement.
// @Tags Units
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createUnitRequest true "Unit data"
// @Success 201 {object} UnitSuccessResponse
// @Failure 400 {object} UnitErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} UnitErrorResponse
// @Router /units [post]
func (h *UnitHandler) Create(c *gin.Context) {
	var req createUnitRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(c, http.StatusBadRequest, "Format request tidak valid")
		return
	}

	unit, err := h.unitService.Create(
		c.Request.Context(),
		req.Name,
		req.Symbol,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"Satuan berhasil dibuat",
		unit,
	)
}

// Update godoc
// @Summary Update a unit
// @Description Update an existing unit of measurement.
// @Tags Units
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Unit ID"
// @Param request body updateUnitRequest true "Updated unit data"
// @Success 200 {object} UnitSuccessResponse
// @Failure 400 {object} UnitErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} UnitErrorResponse
// @Failure 500 {object} UnitErrorResponse
// @Router /units/{id} [put]
func (h *UnitHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID satuan tidak valid")
		return
	}

	var req updateUnitRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(c, http.StatusBadRequest, "Format request tidak valid")
		return
	}

	unit, err := h.unitService.Update(
		c.Request.Context(),
		id,
		req.Name,
		req.Symbol,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Satuan berhasil diperbarui",
		unit,
	)
}

// UpdateStatus godoc
// @Summary Update unit status
// @Description Activate or deactivate a unit.
// @Tags Units
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "Unit ID"
// @Param request body updateUnitStatusRequest true "Unit status"
// @Success 200 {object} UnitSuccessResponse
// @Failure 400 {object} UnitErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} UnitErrorResponse
// @Failure 500 {object} UnitErrorResponse
// @Router /units/{id}/status [patch]
func (h *UnitHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(c, http.StatusBadRequest, "ID satuan tidak valid")
		return
	}

	var req updateUnitStatusRequest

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

	unit, err := h.unitService.UpdateStatus(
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
		"Status satuan berhasil diperbarui",
		unit,
	)
}

func (h *UnitHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrUnitNotFound):
		respondError(c, http.StatusNotFound, err.Error())

	case errors.Is(err, service.ErrUnitNameEmpty),
		errors.Is(err, service.ErrUnitNameTooLong),
		errors.Is(err, service.ErrUnitSymbolEmpty),
		errors.Is(err, service.ErrUnitSymbolTooLong),
		errors.Is(err, service.ErrUnitDuplicateName),
		errors.Is(err, service.ErrUnitDuplicateSymbol),
		errors.Is(err, service.ErrInvalidPagination):
		respondError(c, http.StatusBadRequest, err.Error())

	default:
		log.Printf("ERROR UnitHandler: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
	}
}
