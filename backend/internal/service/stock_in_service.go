package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/shopspring/decimal"

	"stockflow/backend/internal/repository"
)

var (
	ErrStockInWarehouseRequired        = errors.New("warehouse tujuan wajib diisi")
	ErrStockInWarehouseNotFound        = errors.New("warehouse tujuan tidak ditemukan")
	ErrStockInWarehouseInactive        = errors.New("warehouse tujuan tidak aktif")
	ErrStockInItemsRequired            = errors.New("minimal harus ada satu item")
	ErrStockInItemsLimitExceeded       = errors.New("maksimal 100 item dalam satu transaksi")
	ErrStockInProductNotFound          = errors.New("produk tidak ditemukan")
	ErrStockInProductInactive          = errors.New("produk tidak aktif")
	ErrStockInDuplicateProduct         = errors.New("produk tidak boleh muncul lebih dari satu kali")
	ErrStockInInvalidQuantity          = errors.New("quantity harus lebih dari 0")
	ErrStockInInvalidQuantityPrecision = errors.New("quantity maksimal 2 angka desimal")
	ErrStockInInvalidQuantityRange     = errors.New("quantity melebihi batas maksimum")
	ErrStockInNotFound                 = errors.New("stock in tidak ditemukan")
	ErrStockInInvalidCreatedBy         = errors.New("created_by tidak valid")
)

var maxStockInQuantity = decimal.New(999999999999999, -2)

type StockInInput struct {
	DestinationWarehouseID int64
	CreatedBy              int64
	Reason                 string
	Notes                  string
	Items                  []repository.StockInItem
}

type StockInService struct {
	stockInRepo   *repository.StockInRepository
	productRepo   *repository.ProductRepository
	warehouseRepo *repository.WarehouseRepository
}

func NewStockInService(
	stockInRepo *repository.StockInRepository,
	productRepo *repository.ProductRepository,
	warehouseRepo *repository.WarehouseRepository,
) *StockInService {
	return &StockInService{
		stockInRepo:   stockInRepo,
		productRepo:   productRepo,
		warehouseRepo: warehouseRepo,
	}
}

func (s *StockInService) Create(
	ctx context.Context,
	input StockInInput,
) (int64, error) {
	if input.CreatedBy <= 0 {
		return 0, ErrStockInInvalidCreatedBy
	}

	// 1. Validate destination warehouse ID.
	if input.DestinationWarehouseID <= 0 {
		return 0, ErrStockInWarehouseRequired
	}

	// 2. Check destination warehouse.
	warehouse, err := s.warehouseRepo.FindByID(
		ctx,
		input.DestinationWarehouseID,
	)

	if err != nil {
		return 0, fmt.Errorf("gagal memeriksa warehouse: %w", err)
	}

	if warehouse == nil {
		return 0, ErrStockInWarehouseNotFound
	}

	if !strings.EqualFold(strings.TrimSpace(warehouse.Status), "active") {
		return 0, ErrStockInWarehouseInactive
	}

	// 3. Validate items.
	if len(input.Items) == 0 {
		return 0, ErrStockInItemsRequired
	}

	if len(input.Items) > 100 {
		return 0, ErrStockInItemsLimitExceeded
	}

	seenProducts := make(map[int64]bool, len(input.Items))

	for _, item := range input.Items {
		if item.ProductID <= 0 {
			return 0, ErrStockInProductNotFound
		}

		// Prevent duplicate products.
		if seenProducts[item.ProductID] {
			return 0, ErrStockInDuplicateProduct
		}

		seenProducts[item.ProductID] = true

		// Validate quantity.
		if !item.Quantity.IsPositive() {
			return 0, ErrStockInInvalidQuantity
		}

		if !item.Quantity.Round(2).Equal(item.Quantity) {
			return 0, ErrStockInInvalidQuantityPrecision
		}

		if item.Quantity.GreaterThan(maxStockInQuantity) {
			return 0, ErrStockInInvalidQuantityRange
		}

		// Check product.
		product, err := s.productRepo.FindByID(ctx, item.ProductID)
		if err != nil {
			return 0, fmt.Errorf("gagal memeriksa produk: %w", err)
		}

		if product == nil {
			return 0, ErrStockInProductNotFound
		}

		if !strings.EqualFold(strings.TrimSpace(product.Status), "ACTIVE") {
			return 0, ErrStockInProductInactive
		}
	}

	// 4. Generate transaction number.
	transactionNumber, err := generateStockInNumber()
	if err != nil {
		return 0, fmt.Errorf("gagal membuat nomor transaksi: %w", err)
	}

	// 5. Save transaction through repository.
	transactionID, err := s.stockInRepo.Create(
		ctx,
		repository.CreateStockInParams{
			TransactionNumber:      transactionNumber,
			DestinationWarehouseID: input.DestinationWarehouseID,
			CreatedBy:              input.CreatedBy,
			Reason:                 input.Reason,
			Notes:                  input.Notes,
			Items:                  input.Items,
		},
	)

	if err != nil {
		switch {
		case errors.Is(err, repository.ErrStockInWarehouseNotFound):
			return 0, ErrStockInWarehouseNotFound

		case errors.Is(err, repository.ErrStockInWarehouseInactive):
			return 0, ErrStockInWarehouseInactive

		case errors.Is(err, repository.ErrStockInProductNotFound):
			return 0, ErrStockInProductNotFound

		case errors.Is(err, repository.ErrStockInProductInactive):
			return 0, ErrStockInProductInactive

		default:
			return 0, fmt.Errorf("gagal membuat stock in: %w", err)
		}
	}

	return transactionID, nil
}

func (s *StockInService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.StockInHistory, int64, error) {
	// 1. Validate pagination.
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	// 2. Calculate offset.
	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	// 3. Normalize search keyword.
	search = strings.TrimSpace(search)

	// 4. Get stock in history from repository.
	results, total, err := s.stockInRepo.FindAll(
		ctx,
		limit,
		offset,
		search,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil stock in history: %w", err)
	}

	return results, total, nil
}

func (s *StockInService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.StockInDetail, error) {
	// 1. Validate ID.
	if id <= 0 {
		return nil, ErrStockInNotFound
	}

	// 2. Get stock in detail.
	detail, err := s.stockInRepo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("gagal mengambil stock in detail: %w", err)
	}

	// 3. Check transaction existence.
	if detail == nil {
		return nil, ErrStockInNotFound
	}

	return detail, nil
}

func generateStockInNumber() (string, error) {
	randomBytes := make([]byte, 4)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", err
	}

	date := time.Now().UTC().Format("20060102")
	randomCode := hex.EncodeToString(randomBytes)

	return fmt.Sprintf("SIN-%s-%s", date, randomCode), nil
}
