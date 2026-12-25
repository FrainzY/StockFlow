package service

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"stockflow/backend/internal/repository"
)

var (
	ErrUnitNotFound        = errors.New("satuan tidak ditemukan")
	ErrUnitNameEmpty       = errors.New("nama satuan wajib diisi")
	ErrUnitNameTooLong     = errors.New("nama satuan maksimal 50 karakter")
	ErrUnitSymbolEmpty     = errors.New("simbol satuan wajib diisi")
	ErrUnitSymbolTooLong   = errors.New("simbol satuan maksimal 20 karakter")
	ErrUnitDuplicateName   = errors.New("nama satuan sudah digunakan")
	ErrUnitDuplicateSymbol = errors.New("simbol satuan sudah digunakan")
)

type UnitService struct {
	unitRepository *repository.UnitRepository
}

func NewUnitService(unitRepository *repository.UnitRepository) *UnitService {
	return &UnitService{
		unitRepository: unitRepository,
	}
}

func (s *UnitService) GetAll(
	ctx context.Context,
	page, limit int,
) ([]repository.Unit, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	return s.unitRepository.FindAll(ctx, limit, offset)
}

func (s *UnitService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.Unit, error) {
	if id <= 0 {
		return nil, ErrUnitNotFound
	}

	unit, err := s.unitRepository.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if unit == nil {
		return nil, ErrUnitNotFound
	}

	return unit, nil
}

func (s *UnitService) Create(
	ctx context.Context,
	name, symbol string,
) (*repository.Unit, error) {
	name = strings.TrimSpace(name)
	symbol = strings.TrimSpace(symbol)

	if err := validateUnit(name, symbol); err != nil {
		return nil, err
	}

	duplicateName, err := s.unitRepository.IsDuplicateName(ctx, name, 0)
	if err != nil {
		return nil, err
	}
	if duplicateName {
		return nil, ErrUnitDuplicateName
	}

	duplicateSymbol, err := s.unitRepository.IsDuplicateSymbol(ctx, symbol, 0)
	if err != nil {
		return nil, err
	}
	if duplicateSymbol {
		return nil, ErrUnitDuplicateSymbol
	}

	unit := &repository.Unit{
		Name:   name,
		Symbol: symbol,
	}

	if err := s.unitRepository.Create(ctx, unit); err != nil {
		return nil, handleUnitUniqueViolation(err)
	}

	return unit, nil
}

func (s *UnitService) Update(
	ctx context.Context,
	id int64,
	name, symbol string,
) (*repository.Unit, error) {
	name = strings.TrimSpace(name)
	symbol = strings.TrimSpace(symbol)

	if err := validateUnit(name, symbol); err != nil {
		return nil, err
	}

	unit, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	duplicateName, err := s.unitRepository.IsDuplicateName(ctx, name, id)
	if err != nil {
		return nil, err
	}
	if duplicateName {
		return nil, ErrUnitDuplicateName
	}

	duplicateSymbol, err := s.unitRepository.IsDuplicateSymbol(ctx, symbol, id)
	if err != nil {
		return nil, err
	}
	if duplicateSymbol {
		return nil, ErrUnitDuplicateSymbol
	}

	unit.Name = name
	unit.Symbol = symbol

	if err := s.unitRepository.Update(ctx, unit); err != nil {
		if errors.Is(err, repository.ErrUnitNotFound) {
			return nil, ErrUnitNotFound
		}

		return nil, handleUnitUniqueViolation(err)
	}

	return unit, nil
}

func (s *UnitService) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) (*repository.Unit, error) {
	unit, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := s.unitRepository.UpdateStatus(ctx, id, isActive); err != nil {
		if errors.Is(err, repository.ErrUnitNotFound) {
			return nil, ErrUnitNotFound
		}

		return nil, err
	}

	unit.IsActive = isActive

	return unit, nil
}

func validateUnit(name, symbol string) error {
	if name == "" {
		return ErrUnitNameEmpty
	}

	if utf8.RuneCountInString(name) > 50 {
		return ErrUnitNameTooLong
	}

	if symbol == "" {
		return ErrUnitSymbolEmpty
	}

	if utf8.RuneCountInString(symbol) > 20 {
		return ErrUnitSymbolTooLong
	}

	return nil
}

func handleUnitUniqueViolation(err error) error {
	switch repository.GetUnitUniqueViolation(err) {
	case "name":
		return ErrUnitDuplicateName
	case "symbol":
		return ErrUnitDuplicateSymbol
	default:
		return err
	}
}
