package service

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"stockflow/backend/internal/repository"

	"github.com/shopspring/decimal"
)

var (
	ErrProductNotFound                 = errors.New("produk tidak ditemukan")
	ErrProductSKUEmpty                 = errors.New("SKU wajib diisi")
	ErrProductSKUTOOlong               = errors.New("SKU maksimal 50 karakter")
	ErrProductDuplicateSKU             = errors.New("SKU sudah digunakan")
	ErrProductNameEmpty                = errors.New("nama produk wajib diisi")
	ErrProductNameTooLong              = errors.New("nama produk maksimal 150 karakter")
	ErrProductCategoryRequired         = errors.New("kategori wajib dipilih")
	ErrProductCategoryNotFound         = errors.New("kategori tidak ditemukan")
	ErrProductCategoryInactive         = errors.New("kategori tidak aktif")
	ErrProductUnitRequired             = errors.New("satuan wajib dipilih")
	ErrProductUnitNotFound             = errors.New("satuan tidak ditemukan")
	ErrProductUnitInactive             = errors.New("satuan tidak aktif")
	ErrProductInvalidMinStock          = errors.New("minimum stock tidak boleh negatif")
	ErrProductInvalidMinStockPrecision = errors.New("minimum stock maksimal 2 angka desimal")
	ErrProductInvalidMinStockRange     = errors.New("minimum stock melebihi batas maksimum")
	ErrProductInvalidID                = errors.New("ID produk tidak valid")
)

type ProductService struct {
	productRepository  *repository.ProductRepository
	categoryRepository *repository.CategoryRepository
	unitRepository     *repository.UnitRepository
}

func NewProductService(
	productRepository *repository.ProductRepository,
	categoryRepository *repository.CategoryRepository,
	unitRepository *repository.UnitRepository,
) *ProductService {
	return &ProductService{
		productRepository:  productRepository,
		categoryRepository: categoryRepository,
		unitRepository:     unitRepository,
	}
}

func (s *ProductService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.Product, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	return s.productRepository.FindAll(
		ctx,
		limit,
		offset,
		strings.TrimSpace(search),
	)
}

func (s *ProductService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.Product, error) {
	if id <= 0 {
		return nil, ErrProductInvalidID
	}

	product, err := s.productRepository.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if product == nil {
		return nil, ErrProductNotFound
	}

	return product, nil
}

func (s *ProductService) Create(
	ctx context.Context,
	sku, name, description string,
	categoryID, unitID int64,
	minStock decimal.Decimal,
) (*repository.Product, error) {
	sku = strings.TrimSpace(sku)
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)

	if err := validateProduct(sku, name, categoryID, unitID, minStock); err != nil {
		return nil, err
	}

	if err := s.validateCategoryAndUnit(ctx, categoryID, unitID); err != nil {
		return nil, err
	}

	duplicate, err := s.productRepository.IsDuplicateSKU(ctx, sku, 0)
	if err != nil {
		return nil, err
	}
	if duplicate {
		return nil, ErrProductDuplicateSKU
	}

	product := &repository.Product{
		SKU:         sku,
		Name:        name,
		Description: description,
		CategoryID:  categoryID,
		UnitID:      unitID,
		MinStock:    minStock,
	}

	if err := s.productRepository.Create(ctx, product); err != nil {
		return nil, handleProductUniqueViolation(err)
	}

	return product, nil
}

func (s *ProductService) Update(
	ctx context.Context,
	id int64,
	sku, name, description string,
	categoryID, unitID int64,
	minStock decimal.Decimal,
) (*repository.Product, error) {
	product, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	sku = strings.TrimSpace(sku)
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)

	if err := validateProduct(sku, name, categoryID, unitID, minStock); err != nil {
		return nil, err
	}

	if err := s.validateCategoryAndUnit(ctx, categoryID, unitID); err != nil {
		return nil, err
	}

	duplicate, err := s.productRepository.IsDuplicateSKU(ctx, sku, id)
	if err != nil {
		return nil, err
	}
	if duplicate {
		return nil, ErrProductDuplicateSKU
	}

	product.SKU = sku
	product.Name = name
	product.Description = description
	product.CategoryID = categoryID
	product.UnitID = unitID
	product.MinStock = minStock

	if err := s.productRepository.Update(ctx, product); err != nil {
		if errors.Is(err, repository.ErrProductNotFound) {
			return nil, ErrProductNotFound
		}

		return nil, handleProductUniqueViolation(err)
	}

	return product, nil
}

func (s *ProductService) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) (*repository.Product, error) {
	product, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	status := "inactive"
	if isActive {
		status = "active"
	}

	if err := s.productRepository.UpdateStatus(ctx, id, status); err != nil {
		if errors.Is(err, repository.ErrProductNotFound) {
			return nil, ErrProductNotFound
		}

		return nil, err
	}

	product.Status = status

	return product, nil
}

func (s *ProductService) validateCategoryAndUnit(
	ctx context.Context,
	categoryID, unitID int64,
) error {
	category, err := s.categoryRepository.FindByID(ctx, categoryID)
	if err != nil {
		return err
	}
	if category == nil {
		return ErrProductCategoryNotFound
	}
	if !category.IsActive {
		return ErrProductCategoryInactive
	}

	unit, err := s.unitRepository.FindByID(ctx, unitID)
	if err != nil {
		return err
	}
	if unit == nil {
		return ErrProductUnitNotFound
	}
	if !unit.IsActive {
		return ErrProductUnitInactive
	}

	return nil
}

func validateProduct(
	sku, name string,
	categoryID, unitID int64,
	minStock decimal.Decimal,
) error {
	if sku == "" {
		return ErrProductSKUEmpty
	}
	if utf8.RuneCountInString(sku) > 50 {
		return ErrProductSKUTOOlong
	}

	if name == "" {
		return ErrProductNameEmpty
	}
	if utf8.RuneCountInString(name) > 150 {
		return ErrProductNameTooLong
	}

	if categoryID <= 0 {
		return ErrProductCategoryRequired
	}
	if unitID <= 0 {
		return ErrProductUnitRequired
	}

	if minStock.IsNegative() {
		return ErrProductInvalidMinStock
	}

	if !minStock.Truncate(2).Equal(minStock) {
		return ErrProductInvalidMinStockPrecision
	}

	maxMinStock, _ := decimal.NewFromString("9999999999999.99")

	if minStock.GreaterThan(maxMinStock) {
		return ErrProductInvalidMinStockRange
	}

	return nil
}

func handleProductUniqueViolation(err error) error {
	if repository.GetProductUniqueViolation(err) == "sku" {
		return ErrProductDuplicateSKU
	}

	return err
}
