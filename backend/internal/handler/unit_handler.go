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
	Name   string `json:"name"`
	Symbol string `json:"symbol"`
}

type updateUnitRequest struct {
	Name   string `json:"name"`
	Symbol string `json:"symbol"`
}

type updateUnitStatusRequest struct {
	IsActive *bool `json:"is_active"`
}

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
