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
	ErrAdjustmentWarehouseRequired = errors.New("warehouse wajib diisi")
	ErrAdjustmentWarehouseNotFound = errors.New("warehouse tidak ditemukan")
	ErrAdjustmentWarehouseInactive = errors.New("warehouse tidak aktif")

	ErrAdjustmentReasonRequired = errors.New("reason wajib diisi")

	ErrAdjustmentItemsRequired    = errors.New("items wajib diisi")
	ErrAdjustmentProductNotFound  = errors.New("produk tidak ditemukan")
	ErrAdjustmentProductInactive  = errors.New("produk tidak aktif")
	ErrAdjustmentDuplicateProduct = errors.New("produk tidak boleh muncul lebih dari satu kali")

	ErrAdjustmentInvalidQuantity          = errors.New("actual quantity tidak boleh negatif")
	ErrAdjustmentInvalidQuantityPrecision = errors.New("actual quantity maksimal 2 angka desimal")
	ErrAdjustmentInvalidQuantityRange     = errors.New("actual quantity melebihi batas maksimum")

	ErrAdjustmentNotFound         = errors.New("stock adjustment tidak ditemukan")
	ErrAdjustmentNoChanges        = errors.New("tidak ada perubahan stok pada adjustment")
	ErrAdjustmentInvalidCreatedBy = errors.New("created_by tidak valid")
)

var maxAdjustmentQuantity = decimal.New(999999999999999, -2)

type StockAdjustmentInput struct {
	WarehouseID int64
	CreatedBy   int64
	Reason      string
	Notes       string
	Items       []repository.StockAdjustmentItem
}

type StockAdjustmentService struct {
	adjustmentRepo *repository.StockAdjustmentRepository
	productRepo    *repository.ProductRepository
	warehouseRepo  *repository.WarehouseRepository
}

func NewStockAdjustmentService(
	adjustmentRepo *repository.StockAdjustmentRepository,
	productRepo *repository.ProductRepository,
	warehouseRepo *repository.WarehouseRepository,
) *StockAdjustmentService {
	return &StockAdjustmentService{
		adjustmentRepo: adjustmentRepo,
		productRepo:    productRepo,
		warehouseRepo:  warehouseRepo,
	}
}

func (s *StockAdjustmentService) Create(
	ctx context.Context,
	input StockAdjustmentInput,
) (int64, error) {
	// 1. Validate warehouse.
	if input.WarehouseID <= 0 {
		return 0, ErrAdjustmentWarehouseRequired
	}

	if input.CreatedBy <= 0 {
		return 0, ErrAdjustmentInvalidCreatedBy
	}

	warehouse, err := s.warehouseRepo.FindByID(ctx, input.WarehouseID)
	if err != nil {
		return 0, fmt.Errorf("gagal memeriksa warehouse: %w", err)
	}

	if warehouse == nil {
		return 0, ErrAdjustmentWarehouseNotFound
	}

	if !strings.EqualFold(strings.TrimSpace(warehouse.Status), "ACTIVE") {
		return 0, ErrAdjustmentWarehouseInactive
	}

	// 2. Validate reason.
	input.Reason = strings.TrimSpace(input.Reason)

	if input.Reason == "" {
		return 0, ErrAdjustmentReasonRequired
	}

	input.Notes = strings.TrimSpace(input.Notes)

	// 3. Validate items.
	if len(input.Items) == 0 {
		return 0, ErrAdjustmentItemsRequired
	}

	seenProducts := make(map[int64]bool)

	for _, item := range input.Items {
		if item.ProductID <= 0 {
			return 0, ErrAdjustmentProductNotFound
		}

		if seenProducts[item.ProductID] {
			return 0, ErrAdjustmentDuplicateProduct
		}

		seenProducts[item.ProductID] = true

		if item.ActualQuantity.IsNegative() {
			return 0, ErrAdjustmentInvalidQuantity
		}

		if !item.ActualQuantity.Equal(item.ActualQuantity.Truncate(2)) {
			return 0, ErrAdjustmentInvalidQuantityPrecision
		}

		if item.ActualQuantity.GreaterThan(maxAdjustmentQuantity) {
			return 0, ErrAdjustmentInvalidQuantityRange
		}

		product, err := s.productRepo.FindByID(ctx, item.ProductID)
		if err != nil {
			return 0, fmt.Errorf("gagal memeriksa produk: %w", err)
		}

		if product == nil {
			return 0, ErrAdjustmentProductNotFound
		}

		if !strings.EqualFold(strings.TrimSpace(product.Status), "ACTIVE") {
			return 0, ErrAdjustmentProductInactive
		}
	}

	// 4. Generate transaction number.
	randomBytes := make([]byte, 4)

	if _, err := rand.Read(randomBytes); err != nil {
		return 0, fmt.Errorf("gagal membuat nomor transaksi: %w", err)
	}

	transactionNumber := fmt.Sprintf(
		"SA-%s-%s",
		time.Now().Format("20060102"),
		hex.EncodeToString(randomBytes),
	)

	// 5. Create adjustment.
	params := repository.CreateStockAdjustmentParams{
		TransactionNumber: transactionNumber,
		WarehouseID:       input.WarehouseID,
		CreatedBy:         input.CreatedBy,
		Reason:            input.Reason,
		Notes:             input.Notes,
		Items:             input.Items,
	}

	transactionID, err := s.adjustmentRepo.Create(ctx, params)

	if err != nil {
		switch {
		case errors.Is(err, repository.ErrAdjustmentWarehouseNotFound):
			return 0, ErrAdjustmentWarehouseNotFound

		case errors.Is(err, repository.ErrAdjustmentWarehouseInactive):
			return 0, ErrAdjustmentWarehouseInactive

		case errors.Is(err, repository.ErrAdjustmentProductNotFound):
			return 0, ErrAdjustmentProductNotFound

		case errors.Is(err, repository.ErrAdjustmentProductInactive):
			return 0, ErrAdjustmentProductInactive

		case errors.Is(err, repository.ErrAdjustmentNoChanges):
			return 0, ErrAdjustmentNoChanges

		default:
			return 0, fmt.Errorf("gagal membuat stock adjustment: %w", err)
		}
	}

	return transactionID, nil
}

func (s *StockAdjustmentService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.StockAdjustmentHistory, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	results, total, err := s.adjustmentRepo.FindAll(
		ctx,
		limit,
		offset,
		strings.TrimSpace(search),
	)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil stock adjustment: %w", err)
	}

	return results, total, nil
}

func (s *StockAdjustmentService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.StockAdjustmentDetail, error) {
	if id <= 0 {
		return nil, ErrAdjustmentNotFound
	}

	detail, err := s.adjustmentRepo.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("gagal mengambil stock adjustment detail: %w", err)
	}

	if detail == nil {
		return nil, ErrAdjustmentNotFound
	}

	return detail, nil
}
