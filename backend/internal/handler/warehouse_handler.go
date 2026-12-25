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
