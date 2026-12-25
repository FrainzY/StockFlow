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
	ErrStockOutWarehouseRequired = errors.New("warehouse sumber wajib diisi")
	ErrStockOutWarehouseNotFound = errors.New("warehouse sumber tidak ditemukan")
	ErrStockOutWarehouseInactive = errors.New("warehouse sumber tidak aktif")

	ErrStockOutItemsRequired    = errors.New("minimal harus ada satu item")
	ErrStockOutProductNotFound  = errors.New("produk tidak ditemukan")
	ErrStockOutProductInactive  = errors.New("produk tidak aktif")
	ErrStockOutDuplicateProduct = errors.New("produk tidak boleh muncul lebih dari satu kali")

	ErrStockOutInvalidQuantity          = errors.New("quantity harus lebih dari 0")
	ErrStockOutInvalidQuantityPrecision = errors.New("quantity maksimal 2 angka desimal")
	ErrStockOutInvalidQuantityRange     = errors.New("quantity melebihi batas maksimum")

	ErrStockOutInsufficientStock = errors.New("stok tidak mencukupi")
	ErrStockOutNotFound          = errors.New("stock out tidak ditemukan")
	ErrStockOutInvalidCreatedBy  = errors.New("created_by tidak valid")
)

var maxStockOutQuantity = decimal.New(999999999999999, -2)

type StockOutInput struct {
	SourceWarehouseID int64
	CreatedBy         int64
	Reason            string
	Notes             string
	Items             []repository.StockOutItem
}

type StockOutService struct {
	stockOutRepo  *repository.StockOutRepository
	productRepo   *repository.ProductRepository
	warehouseRepo *repository.WarehouseRepository
}

func NewStockOutService(
	stockOutRepo *repository.StockOutRepository,
	productRepo *repository.ProductRepository,
	warehouseRepo *repository.WarehouseRepository,
) *StockOutService {
	return &StockOutService{
		stockOutRepo:  stockOutRepo,
		productRepo:   productRepo,
		warehouseRepo: warehouseRepo,
	}
}

func (s *StockOutService) Create(
	ctx context.Context,
	input StockOutInput,
) (int64, error) {
	// 1. Validate source warehouse ID.
	if input.SourceWarehouseID <= 0 {
		return 0, ErrStockOutWarehouseRequired
	}

	if input.CreatedBy <= 0 {
		return 0, ErrStockOutInvalidCreatedBy
	}

	// 2. Check source warehouse.
	warehouse, err := s.warehouseRepo.FindByID(
		ctx,
		input.SourceWarehouseID,
	)
	if err != nil {
		return 0, fmt.Errorf("gagal memeriksa warehouse: %w", err)
	}

	if warehouse == nil {
		return 0, ErrStockOutWarehouseNotFound
	}

	if !strings.EqualFold(strings.TrimSpace(warehouse.Status), "ACTIVE") {
		return 0, ErrStockOutWarehouseInactive
	}

	// 3. Validate items.
	if len(input.Items) == 0 {
		return 0, ErrStockOutItemsRequired
	}

	seenProducts := make(map[int64]bool, len(input.Items))

	for _, item := range input.Items {
		if item.ProductID <= 0 {
			return 0, ErrStockOutProductNotFound
		}

		// Prevent duplicate products.
		if seenProducts[item.ProductID] {
			return 0, ErrStockOutDuplicateProduct
		}

		seenProducts[item.ProductID] = true

		// Validate quantity.
		if !item.Quantity.IsPositive() {
			return 0, ErrStockOutInvalidQuantity
		}

		if !item.Quantity.Round(2).Equal(item.Quantity) {
			return 0, ErrStockOutInvalidQuantityPrecision
		}

		if item.Quantity.GreaterThan(maxStockOutQuantity) {
			return 0, ErrStockOutInvalidQuantityRange
		}

		// Check product.
		product, err := s.productRepo.FindByID(ctx, item.ProductID)
		if err != nil {
			return 0, fmt.Errorf("gagal memeriksa produk: %w", err)
		}

		if product == nil {
			return 0, ErrStockOutProductNotFound
		}

		if !strings.EqualFold(strings.TrimSpace(product.Status), "ACTIVE") {
			return 0, ErrStockOutProductInactive
		}
	}

	// 4. Generate transaction number.
	transactionNumber, err := generateStockOutNumber()
	if err != nil {
		return 0, fmt.Errorf("gagal membuat nomor transaksi: %w", err)
	}

	// 5. Save transaction through repository.
	transactionID, err := s.stockOutRepo.Create(
		ctx,
		repository.CreateStockOutParams{
			TransactionNumber: transactionNumber,
			SourceWarehouseID: input.SourceWarehouseID,
			CreatedBy:         input.CreatedBy,
			Reason:            input.Reason,
			Notes:             input.Notes,
			Items:             input.Items,
		},
	)
	if err != nil {
		switch {
		case errors.Is(err, repository.ErrStockOutWarehouseNotFound):
			return 0, ErrStockOutWarehouseNotFound

		case errors.Is(err, repository.ErrStockOutWarehouseInactive):
			return 0, ErrStockOutWarehouseInactive

		case errors.Is(err, repository.ErrStockOutProductNotFound):
			return 0, ErrStockOutProductNotFound

		case errors.Is(err, repository.ErrStockOutProductInactive):
			return 0, ErrStockOutProductInactive

		case errors.Is(err, repository.ErrStockOutInsufficientStock):
			return 0, ErrStockOutInsufficientStock

		default:
			return 0, fmt.Errorf("gagal membuat stock out: %w", err)
		}
	}

	return transactionID, nil
}

func (s *StockOutService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.StockOutHistory, int64, error) {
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

	// 4. Get stock out history from repository.
	results, total, err := s.stockOutRepo.FindAll(
		ctx,
		limit,
		offset,
		search,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil stock out history: %w", err)
	}

	return results, total, nil
}

func (s *StockOutService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.StockOutDetail, error) {
	// 1. Validate ID.
	if id <= 0 {
		return nil, ErrStockOutNotFound
	}

	// 2. Get stock out detail.
	detail, err := s.stockOutRepo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("gagal mengambil stock out detail: %w", err)
	}

	// 3. Check transaction existence.
	if detail == nil {
		return nil, ErrStockOutNotFound
	}

	return detail, nil
}

func generateStockOutNumber() (string, error) {
	randomBytes := make([]byte, 4)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", err
	}

	date := time.Now().UTC().Format("20060102")
	randomCode := hex.EncodeToString(randomBytes)

	return fmt.Sprintf("SOUT-%s-%s", date, randomCode), nil
}
