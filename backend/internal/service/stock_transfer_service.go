package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"stockflow/backend/internal/repository"

	"github.com/shopspring/decimal"
)

type StockTransferService struct {
	transferRepository  *repository.StockTransferRepository
	productRepository   *repository.ProductRepository
	warehouseRepository *repository.WarehouseRepository
}

type CreateStockTransferInput struct {
	SourceWarehouseID      int64
	DestinationWarehouseID int64
	CreatedBy              int64
	Reason                 string
	Notes                  string
	Items                  []repository.StockTransferItem
}

func NewStockTransferService(
	transferRepository *repository.StockTransferRepository,
	productRepository *repository.ProductRepository,
	warehouseRepository *repository.WarehouseRepository,
) *StockTransferService {
	return &StockTransferService{
		transferRepository:  transferRepository,
		productRepository:   productRepository,
		warehouseRepository: warehouseRepository,
	}
}

var (
	ErrTransferWarehouseRequired = errors.New("warehouse asal dan tujuan wajib diisi")
	ErrTransferSameWarehouse     = errors.New("warehouse asal dan tujuan tidak boleh sama")
	ErrTransferWarehouseNotFound = errors.New("warehouse tidak ditemukan")
	ErrTransferWarehouseInactive = errors.New("warehouse tidak aktif")
	ErrTransferItemsRequired     = errors.New("item transfer wajib diisi")
	ErrTransferProductNotFound   = errors.New("produk tidak ditemukan")
	ErrTransferProductInactive   = errors.New("produk tidak aktif")
	ErrTransferDuplicateProduct  = errors.New("produk tidak boleh muncul lebih dari satu kali")
	ErrTransferInvalidQuantity   = errors.New("quantity harus lebih dari 0")
	ErrTransferDecimalPrecision  = errors.New("quantity maksimal 2 angka desimal")
	ErrTransferQuantityOverflow  = errors.New("quantity melebihi batas maksimum")
	ErrTransferInsufficientStock = errors.New("stok tidak mencukupi")
)

func (s *StockTransferService) validateWarehouses(
	ctx context.Context,
	sourceWarehouseID int64,
	destinationWarehouseID int64,
) error {
	if sourceWarehouseID <= 0 || destinationWarehouseID <= 0 {
		return ErrTransferWarehouseRequired
	}

	if sourceWarehouseID == destinationWarehouseID {
		return ErrTransferSameWarehouse
	}

	// Validate source warehouse.
	source, err := s.warehouseRepository.FindByID(ctx, sourceWarehouseID)
	if err != nil {
		return fmt.Errorf("gagal mengambil warehouse asal: %w", err)
	}

	if source == nil {
		return ErrTransferWarehouseNotFound
	}

	if !strings.EqualFold(source.Status, "ACTIVE") {
		return fmt.Errorf("%w: %s", ErrTransferWarehouseInactive, source.Name)
	}

	// Validate destination warehouse.
	destination, err := s.warehouseRepository.FindByID(ctx, destinationWarehouseID)
	if err != nil {
		return fmt.Errorf("gagal mengambil warehouse tujuan: %w", err)
	}

	if destination == nil {
		return ErrTransferWarehouseNotFound
	}

	if !strings.EqualFold(destination.Status, "ACTIVE") {
		return fmt.Errorf("%w: %s", ErrTransferWarehouseInactive, destination.Name)
	}

	return nil
}

func (s *StockTransferService) validateItems(
	ctx context.Context,
	items []repository.StockTransferItem,
) error {
	if len(items) == 0 {
		return ErrTransferItemsRequired
	}

	seenProducts := make(map[int64]bool)

	maxQuantity := decimal.NewFromInt(999999999999999).Shift(-2)

	for _, item := range items {
		if item.ProductID <= 0 {
			return ErrTransferProductNotFound
		}

		if seenProducts[item.ProductID] {
			return fmt.Errorf(
				"%w: product ID %d",
				ErrTransferDuplicateProduct,
				item.ProductID,
			)
		}

		seenProducts[item.ProductID] = true

		product, err := s.productRepository.FindByID(ctx, item.ProductID)
		if err != nil {
			return fmt.Errorf("gagal mengambil produk: %w", err)
		}

		if product == nil {
			return fmt.Errorf(
				"%w: product ID %d",
				ErrTransferProductNotFound,
				item.ProductID,
			)
		}

		if !strings.EqualFold(product.Status, "ACTIVE") {
			return fmt.Errorf(
				"%w: %s",
				ErrTransferProductInactive,
				product.Name,
			)
		}

		if !item.Quantity.GreaterThan(decimal.Zero) {
			return fmt.Errorf(
				"%w: product ID %d",
				ErrTransferInvalidQuantity,
				item.ProductID,
			)
		}

		if item.Quantity.Exponent() < -2 {
			return fmt.Errorf(
				"%w: product ID %d",
				ErrTransferDecimalPrecision,
				item.ProductID,
			)
		}

		if item.Quantity.GreaterThan(maxQuantity) {
			return fmt.Errorf(
				"%w: product ID %d",
				ErrTransferQuantityOverflow,
				item.ProductID,
			)
		}
	}

	return nil
}

func (s *StockTransferService) Create(
	ctx context.Context,
	input CreateStockTransferInput,
) (int64, error) {
	// 1. Validate warehouses.
	if err := s.validateWarehouses(
		ctx,
		input.SourceWarehouseID,
		input.DestinationWarehouseID,
	); err != nil {
		return 0, err
	}

	// 2. Validate products and quantities.
	if err := s.validateItems(ctx, input.Items); err != nil {
		return 0, err
	}

	// 3. Generate unique transaction number.
	randomBytes := make([]byte, 4)

	if _, err := rand.Read(randomBytes); err != nil {
		return 0, fmt.Errorf("gagal membuat nomor transaksi: %w", err)
	}

	transactionNumber := fmt.Sprintf(
		"STR-%s-%s",
		time.Now().Format("20060102"),
		hex.EncodeToString(randomBytes),
	)

	// 4. Prepare repository parameters.
	params := repository.CreateStockTransferParams{
		TransactionNumber:      transactionNumber,
		SourceWarehouseID:      input.SourceWarehouseID,
		DestinationWarehouseID: input.DestinationWarehouseID,
		CreatedBy:              input.CreatedBy,
		Reason:                 input.Reason,
		Notes:                  input.Notes,
		Items:                  input.Items,
	}

	// 5. Execute stock transfer.
	transactionID, err := s.transferRepository.Create(ctx, params)
	if err != nil {
		if errors.Is(err, repository.ErrTransferInsufficientStock) {
			return 0, fmt.Errorf(
				"%w: %v",
				ErrTransferInsufficientStock,
				err,
			)
		}

		return 0, fmt.Errorf("gagal membuat stock transfer: %w", err)
	}

	return transactionID, nil
}

func (s *StockTransferService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.StockTransferHistory, int64, error) {
	if page < 1 {
		page = 1
	}

	if limit < 1 {
		limit = 10
	}

	if limit > 100 {
		limit = 100
	}

	offset := (page - 1) * limit

	results, total, err := s.transferRepository.FindAll(
		ctx,
		limit,
		offset,
		search,
	)
	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal mengambil stock transfer: %w",
			err,
		)
	}

	return results, total, nil
}

func (s *StockTransferService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.StockTransferDetail, error) {
	if id <= 0 {
		return nil, errors.New("ID stock transfer tidak valid")
	}

	result, err := s.transferRepository.FindByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf(
			"gagal mengambil detail stock transfer: %w",
			err,
		)
	}

	if result == nil {
		return nil, nil
	}

	return result, nil
}
