package handler

import (
	"errors"
	"net/http"
	"strconv"

	"stockflow/backend/internal/service"

	"github.com/gin-gonic/gin"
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

	units, total, err := h.unitService.GetAll(c.Request.Context(), page, limit)
	if err != nil {
		h.handleError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   units,
		"meta": gin.H{
			"page":  page,
			"limit": limit,
			"total": total,
		},
	})
}

func (h *UnitHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID satuan tidak valid",
		})
		return
	}

	unit, err := h.unitService.GetByID(c.Request.Context(), id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   unit,
	})
}

func (h *UnitHandler) Create(c *gin.Context) {
	var req createUnitRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusCreated, gin.H{
		"status":  "success",
		"message": "Satuan berhasil dibuat",
		"data":    unit,
	})
}

func (h *UnitHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID satuan tidak valid",
		})
		return
	}

	var req updateUnitRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Satuan berhasil diperbarui",
		"data":    unit,
	})
}

func (h *UnitHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID satuan tidak valid",
		})
		return
	}

	var req updateUnitStatusRequest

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

	unit, err := h.unitService.UpdateStatus(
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
		"message": "Status satuan berhasil diperbarui",
		"data":    unit,
	})
}

func (h *UnitHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrUnitNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"status":  "error",
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrUnitNameEmpty),
		errors.Is(err, service.ErrUnitNameTooLong),
		errors.Is(err, service.ErrUnitSymbolEmpty),
		errors.Is(err, service.ErrUnitSymbolTooLong),
		errors.Is(err, service.ErrUnitDuplicateName),
		errors.Is(err, service.ErrUnitDuplicateSymbol),
		errors.Is(err, service.ErrInvalidPagination):
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": err.Error(),
		})

	default:
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Terjadi kesalahan pada server",
		})
	}
}
