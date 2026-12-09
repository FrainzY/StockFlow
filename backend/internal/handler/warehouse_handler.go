package handler

import (
	"errors"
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
	Code     string `json:"code"`
	Name     string `json:"name"`
	Location string `json:"location"`
}

type updateWarehouseRequest struct {
	Code     string `json:"code"`
	Name     string `json:"name"`
	Location string `json:"location"`
}

type updateWarehouseStatusRequest struct {
	IsActive *bool `json:"is_active"`
}

func (h *WarehouseHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "page harus berupa angka",
		})
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "limit harus berupa angka",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   warehouses,
		"meta": gin.H{
			"page":  page,
			"limit": limit,
			"total": total,
		},
	})
}

func (h *WarehouseHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID warehouse tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   warehouse,
	})
}

func (h *WarehouseHandler) Create(c *gin.Context) {
	var req createWarehouseRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusCreated, gin.H{
		"status":  "success",
		"message": "Warehouse berhasil dibuat",
		"data":    warehouse,
	})
}

func (h *WarehouseHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID warehouse tidak valid",
		})
		return
	}

	var req updateWarehouseRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format request tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Warehouse berhasil diperbarui",
		"data":    warehouse,
	})
}

func (h *WarehouseHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "ID warehouse tidak valid",
		})
		return
	}

	var req updateWarehouseStatusRequest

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

	warehouse, err := h.warehouseService.UpdateStatus(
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
		"message": "Status warehouse berhasil diperbarui",
		"data":    warehouse,
	})
}

func (h *WarehouseHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrWarehouseNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"status":  "error",
			"message": err.Error(),
		})

	case errors.Is(err, service.ErrWarehouseCodeEmpty),
		errors.Is(err, service.ErrWarehouseCodeTooLong),
		errors.Is(err, service.ErrWarehouseNameEmpty),
		errors.Is(err, service.ErrWarehouseNameTooLong),
		errors.Is(err, service.ErrWarehouseLocationTooLong),
		errors.Is(err, service.ErrWarehouseDuplicateCode),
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
