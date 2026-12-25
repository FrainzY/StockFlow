package service

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"stockflow/backend/internal/repository"
)

var (
	ErrWarehouseNotFound        = errors.New("warehouse tidak ditemukan")
	ErrWarehouseCodeEmpty       = errors.New("kode warehouse wajib diisi")
	ErrWarehouseCodeTooLong     = errors.New("kode warehouse maksimal 30 karakter")
	ErrWarehouseNameEmpty       = errors.New("nama warehouse wajib diisi")
	ErrWarehouseNameTooLong     = errors.New("nama warehouse maksimal 100 karakter")
	ErrWarehouseLocationTooLong = errors.New("lokasi warehouse maksimal 500 karakter")
	ErrWarehouseDuplicateCode   = errors.New("kode warehouse sudah digunakan")
)

type WarehouseService struct {
	warehouseRepository *repository.WarehouseRepository
}

func NewWarehouseService(
	warehouseRepository *repository.WarehouseRepository,
) *WarehouseService {
	return &WarehouseService{
		warehouseRepository: warehouseRepository,
	}
}

func (s *WarehouseService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.Warehouse, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	return s.warehouseRepository.FindAll(
		ctx,
		limit,
		offset,
		strings.TrimSpace(search),
	)
}

func (s *WarehouseService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.Warehouse, error) {
	if id <= 0 {
		return nil, ErrWarehouseNotFound
	}

	warehouse, err := s.warehouseRepository.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if warehouse == nil {
		return nil, ErrWarehouseNotFound
	}

	return warehouse, nil
}

func (s *WarehouseService) Create(
	ctx context.Context,
	code, name, location string,
) (*repository.Warehouse, error) {
	code = strings.TrimSpace(code)
	name = strings.TrimSpace(name)
	location = strings.TrimSpace(location)

	if err := validateWarehouse(code, name, location); err != nil {
		return nil, err
	}

	exists, err := s.warehouseRepository.IsDuplicateCode(
		ctx,
		code,
		0,
	)
	if err != nil {
		return nil, err
	}

	if exists {
		return nil, ErrWarehouseDuplicateCode
	}

	warehouse := &repository.Warehouse{
		Code:     code,
		Name:     name,
		Location: location,
	}

	if err := s.warehouseRepository.Create(ctx, warehouse); err != nil {
		return nil, s.handleUniqueViolation(err)
	}

	return warehouse, nil
}

func (s *WarehouseService) Update(
	ctx context.Context,
	id int64,
	code, name, location string,
) (*repository.Warehouse, error) {
	code = strings.TrimSpace(code)
	name = strings.TrimSpace(name)
	location = strings.TrimSpace(location)

	if err := validateWarehouse(code, name, location); err != nil {
		return nil, err
	}

	warehouse, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	exists, err := s.warehouseRepository.IsDuplicateCode(
		ctx,
		code,
		id,
	)
	if err != nil {
		return nil, err
	}

	if exists {
		return nil, ErrWarehouseDuplicateCode
	}

	warehouse.Code = code
	warehouse.Name = name
	warehouse.Location = location

	if err := s.warehouseRepository.Update(ctx, warehouse); err != nil {
		if errors.Is(err, repository.ErrWarehouseNotFound) {
			return nil, ErrWarehouseNotFound
		}

		return nil, s.handleUniqueViolation(err)
	}

	return warehouse, nil
}

func (s *WarehouseService) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) (*repository.Warehouse, error) {
	warehouse, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	status := "inactive"
	if isActive {
		status = "active"
	}

	if err := s.warehouseRepository.UpdateStatus(ctx, id, status); err != nil {
		if errors.Is(err, repository.ErrWarehouseNotFound) {
			return nil, ErrWarehouseNotFound
		}

		return nil, err
	}

	warehouse.Status = status

	return warehouse, nil
}

func validateWarehouse(
	code, name, location string,
) error {
	if code == "" {
		return ErrWarehouseCodeEmpty
	}

	if utf8.RuneCountInString(code) > 30 {
		return ErrWarehouseCodeTooLong
	}

	if name == "" {
		return ErrWarehouseNameEmpty
	}

	if utf8.RuneCountInString(name) > 100 {
		return ErrWarehouseNameTooLong
	}

	if utf8.RuneCountInString(location) > 500 {
		return ErrWarehouseLocationTooLong
	}

	return nil
}

func (s *WarehouseService) handleUniqueViolation(err error) error {
	switch repository.GetWarehouseUniqueViolation(err) {
	case "code":
		return ErrWarehouseDuplicateCode
	default:
		return err
	}
}
