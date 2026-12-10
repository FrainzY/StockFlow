package service

import (
	"context"
	"errors"

	"stockflow/backend/internal/repository"
)

var (
	ErrInventoryNotFound          = errors.New("inventory tidak ditemukan")
	ErrInventoryProductNotFound   = errors.New("produk tidak ditemukan")
	ErrInventoryWarehouseNotFound = errors.New("warehouse tidak ditemukan")
)

type InventoryService struct {
	inventoryRepo *repository.InventoryRepository
	productRepo   *repository.ProductRepository
	warehouseRepo *repository.WarehouseRepository
}

func NewInventoryService(
	inventoryRepo *repository.InventoryRepository,
	productRepo *repository.ProductRepository,
	warehouseRepo *repository.WarehouseRepository,
) *InventoryService {
	return &InventoryService{
		inventoryRepo: inventoryRepo,
		productRepo:   productRepo,
		warehouseRepo: warehouseRepo,
	}
}

func (s *InventoryService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.Inventory, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	return s.inventoryRepo.FindAll(ctx, limit, offset, search)
}

func (s *InventoryService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.Inventory, error) {
	inventory, err := s.inventoryRepo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if inventory == nil {
		return nil, ErrInventoryNotFound
	}

	return inventory, nil
}

func (s *InventoryService) GetByProductID(
	ctx context.Context,
	productID int64,
) ([]repository.Inventory, error) {
	product, err := s.productRepo.FindByID(ctx, productID)
	if err != nil {
		return nil, err
	}

	if product == nil {
		return nil, ErrInventoryProductNotFound
	}

	return s.inventoryRepo.FindByProductID(ctx, productID)
}

func (s *InventoryService) GetByWarehouseID(
	ctx context.Context,
	warehouseID int64,
) ([]repository.Inventory, error) {
	warehouse, err := s.warehouseRepo.FindByID(ctx, warehouseID)
	if err != nil {
		return nil, err
	}

	if warehouse == nil {
		return nil, ErrInventoryWarehouseNotFound
	}

	return s.inventoryRepo.FindByWarehouseID(ctx, warehouseID)
}
