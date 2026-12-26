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

type InventorySuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty"`
	Data    any    `json:"data"`
}

type InventoryListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Data       any    `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type InventoryErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Inventory tidak ditemukan"`
}

// GetAll godoc
// @Summary Get all inventory
// @Description Retrieve a paginated list of inventory with optional search.
// @Tags Inventory
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1)
// @Param search query string false "Search inventory by product or warehouse"
// @Success 200 {object} InventoryListSuccessResponse
// @Failure 400 {object} InventoryErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} InventoryErrorResponse
// @Router /inventory [get]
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

// GetByID godoc
// @Summary Get inventory by ID
// @Description Retrieve inventory details by its ID.
// @Tags Inventory
// @Security BearerAuth
// @Produce json
// @Param id path int true "Inventory ID"
// @Success 200 {object} InventorySuccessResponse
// @Failure 400 {object} InventoryErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} InventoryErrorResponse
// @Failure 500 {object} InventoryErrorResponse
// @Router /inventory/{id} [get]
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

// GetByProductID godoc
// @Summary Get inventory by product ID
// @Description Retrieve inventory balances across warehouses for a specific product.
// @Tags Inventory
// @Security BearerAuth
// @Produce json
// @Param productId path int true "Product ID"
// @Success 200 {object} InventorySuccessResponse
// @Failure 400 {object} InventoryErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} InventoryErrorResponse
// @Failure 500 {object} InventoryErrorResponse
// @Router /inventory/product/{productId} [get]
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

// GetByWarehouseID godoc
// @Summary Get inventory by warehouse ID
// @Description Retrieve inventory balances for all products in a specific warehouse.
// @Tags Inventory
// @Security BearerAuth
// @Produce json
// @Param warehouseId path int true "Warehouse ID"
// @Success 200 {object} InventorySuccessResponse
// @Failure 400 {object} InventoryErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} InventoryErrorResponse
// @Failure 500 {object} InventoryErrorResponse
// @Router /inventory/warehouse/{warehouseId} [get]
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
