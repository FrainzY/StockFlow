package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type InventoryHandler struct {
	inventoryService *service.InventoryService
}

func NewInventoryHandler(
	inventoryService *service.InventoryService,
) *InventoryHandler {
	return &InventoryHandler{
		inventoryService: inventoryService,
	}
}

func (h *InventoryHandler) GetAll(c *gin.Context) {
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

	inventories, total, err := h.inventoryService.GetAll(
		c.Request.Context(),
		page,
		limit,
		search,
	)
	if err != nil {
		if errors.Is(err, service.ErrInvalidPagination) {
			respondError(
				c,
				http.StatusBadRequest,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetAll Inventory: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Gagal mengambil data inventory",
		)
		return
	}

	respondPaginated(
		c,
		inventories,
		page,
		limit,
		total,
	)
}

func (h *InventoryHandler) GetByID(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID inventory tidak valid",
		)
		return
	}

	inventory, err := h.inventoryService.GetByID(
		c.Request.Context(),
		id,
	)
	if err != nil {
		if errors.Is(err, service.ErrInventoryNotFound) {
			respondError(
				c,
				http.StatusNotFound,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetByID Inventory: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Gagal mengambil detail inventory",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		inventory,
	)
}

func (h *InventoryHandler) GetByProductID(c *gin.Context) {
	productID, err := strconv.ParseInt(c.Param("productId"), 10, 64)
	if err != nil || productID <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID produk tidak valid",
		)
		return
	}

	inventories, err := h.inventoryService.GetByProductID(
		c.Request.Context(),
		productID,
	)
	if err != nil {
		if errors.Is(err, service.ErrInventoryProductNotFound) {
			respondError(
				c,
				http.StatusNotFound,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetByProductID Inventory: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Gagal mengambil inventory produk",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		inventories,
	)
}

func (h *InventoryHandler) GetByWarehouseID(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("warehouseId"), 10, 64)
	if err != nil || warehouseID <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID warehouse tidak valid",
		)
		return
	}

	inventories, err := h.inventoryService.GetByWarehouseID(
		c.Request.Context(),
		warehouseID,
	)
	if err != nil {
		if errors.Is(err, service.ErrInventoryWarehouseNotFound) {
			respondError(
				c,
				http.StatusNotFound,
				err.Error(),
			)
			return
		}

		log.Printf("ERROR GetByWarehouseID Inventory: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Gagal mengambil inventory warehouse",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		inventories,
	)
}
