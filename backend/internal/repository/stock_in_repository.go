package repository

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/shopspring/decimal"
)

type StockInItem struct {
	ProductID int64
	Quantity  decimal.Decimal
}

type CreateStockInParams struct {
	TransactionNumber      string
	DestinationWarehouseID int64
	CreatedBy              int64
	Reason                 string
	Notes                  string
	Items                  []StockInItem
}

type StockInHistory struct {
	ID                     int64     `json:"id"`
	TransactionNumber      string    `json:"transaction_number"`
	Status                 string    `json:"status"`
	DestinationWarehouseID int64     `json:"destination_warehouse_id"`
	WarehouseCode          string    `json:"warehouse_code"`
	WarehouseName          string    `json:"warehouse_name"`
	CreatedBy              int64     `json:"created_by"`
	CreatedByName          string    `json:"created_by_name"`
	Reason                 string    `json:"reason"`
	Notes                  string    `json:"notes"`
	TotalItems             int64     `json:"total_items"`
	CreatedAt              time.Time `json:"created_at"`
}

type StockInDetail struct {
	ID                     int64               `json:"id"`
	TransactionNumber      string              `json:"transaction_number"`
	Status                 string              `json:"status"`
	DestinationWarehouseID int64               `json:"destination_warehouse_id"`
	WarehouseCode          string              `json:"warehouse_code"`
	WarehouseName          string              `json:"warehouse_name"`
	CreatedBy              int64               `json:"created_by"`
	CreatedByName          string              `json:"created_by_name"`
	Reason                 string              `json:"reason"`
	Notes                  string              `json:"notes"`
	CreatedAt              time.Time           `json:"created_at"`
	Items                  []StockInDetailItem `json:"items"`
}

type StockInDetailItem struct {
	ID          int64           `json:"id"`
	ProductID   int64           `json:"product_id"`
	SKU         string          `json:"sku"`
	ProductName string          `json:"product_name"`
	UnitSymbol  string          `json:"unit_symbol"`
	Quantity    decimal.Decimal `json:"quantity"`
}

type StockInRepository struct {
	db               *pgxpool.Pool
	notificationRepo *NotificationRepository
}

var (
	ErrStockInWarehouseNotFound = errors.New("warehouse tujuan tidak ditemukan")
	ErrStockInWarehouseInactive = errors.New("warehouse tujuan tidak aktif")
	ErrStockInProductNotFound   = errors.New("produk tidak ditemukan")
	ErrStockInProductInactive   = errors.New("produk tidak aktif")
)

func NewStockInRepository(
	db *pgxpool.Pool,
	notificationRepo *NotificationRepository,
) *StockInRepository {
	return &StockInRepository{
		db:               db,
		notificationRepo: notificationRepo,
	}
}

func (r *StockInRepository) Create(
	ctx context.Context,
	params CreateStockInParams,
) (int64, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("gagal memulai transaksi: %w", err)
	}

	// Pastikan rollback tetap dicoba meskipun request context dibatalkan.
	defer tx.Rollback(context.Background())

	// 1. Lock and validate destination warehouse.
	var warehouseStatus string

	err = tx.QueryRow(ctx, `
		SELECT status
		FROM warehouses
		WHERE id = $1
		FOR UPDATE
	`, params.DestinationWarehouseID).Scan(&warehouseStatus)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return 0, ErrStockInWarehouseNotFound
		}

		return 0, fmt.Errorf("gagal mengunci warehouse: %w", err)
	}

	if !strings.EqualFold(strings.TrimSpace(warehouseStatus), "active") {
		return 0, ErrStockInWarehouseInactive
	}

	// 2. Sort items to ensure deterministic product lock ordering.
	items := append([]StockInItem(nil), params.Items...)

	sort.Slice(items, func(i, j int) bool {
		return items[i].ProductID < items[j].ProductID
	})

	// 3. Lock and validate all products.
	for _, item := range items {
		var productStatus string

		err = tx.QueryRow(ctx, `
			SELECT status
			FROM products
			WHERE id = $1
			FOR UPDATE
		`, item.ProductID).Scan(&productStatus)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return 0, ErrStockInProductNotFound
			}

			return 0, fmt.Errorf(
				"gagal mengunci product ID %d: %w",
				item.ProductID,
				err,
			)
		}

		if !strings.EqualFold(strings.TrimSpace(productStatus), "active") {
			return 0, ErrStockInProductInactive
		}
	}

	// 4. Insert transaction header.
	var transactionID int64

	err = tx.QueryRow(ctx, `
		INSERT INTO stock_transactions (
			transaction_number,
			type,
			status,
			destination_warehouse_id,
			created_by,
			reason,
			notes
		)
		VALUES ($1, 'IN', 'POSTED', $2, $3, NULLIF($4, ''), NULLIF($5, ''))
		RETURNING id
	`,
		params.TransactionNumber,
		params.DestinationWarehouseID,
		params.CreatedBy,
		params.Reason,
		params.Notes,
	).Scan(&transactionID)

	if err != nil {
		return 0, fmt.Errorf(
			"gagal menyimpan transaction header: %w",
			err,
		)
	}

	// 5. Process each item.
	for _, item := range items {
		// Insert transaction item.
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_transaction_items (
				transaction_id,
				product_id,
				quantity
			)
			VALUES ($1, $2, $3)
		`,
			transactionID,
			item.ProductID,
			item.Quantity,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan transaction item: %w",
				err,
			)
		}

		// Add stock to inventory.
		var balanceAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			INSERT INTO inventory_stocks (
				product_id,
				warehouse_id,
				quantity
			)
			VALUES ($1, $2, $3)
			ON CONFLICT (product_id, warehouse_id)
			DO UPDATE SET
				quantity = inventory_stocks.quantity + EXCLUDED.quantity,
				updated_at = NOW()
			RETURNING quantity
		`,
			item.ProductID,
			params.DestinationWarehouseID,
			item.Quantity,
		).Scan(&balanceAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal memperbarui inventory: %w",
				err,
			)
		}

		// Insert stock movement.
		_, err = tx.Exec(ctx, `
			INSERT INTO stock_movements (
				transaction_id,
				product_id,
				warehouse_id,
				quantity_change,
				balance_after
			)
			VALUES ($1, $2, $3, $4, $5)
		`,
			transactionID,
			item.ProductID,
			params.DestinationWarehouseID,
			item.Quantity,
			balanceAfter,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan stock movement: %w",
				err,
			)
		}
	}

	// 6. Create Stock In notification.
	err = r.notificationRepo.CreateForAdminsAndManagers(
		ctx,
		tx,
		params.CreatedBy,
		"Stock In Baru",
		fmt.Sprintf(
			"Transaksi stock in %s berhasil dibuat.",
			params.TransactionNumber,
		),
		"STOCK_IN",
		"STOCK_IN",
		transactionID,
	)

	if err != nil {
		return 0, fmt.Errorf(
			"gagal membuat notifikasi stock in: %w",
			err,
		)
	}

	// 7. Commit transaction.
	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf(
			"gagal commit stock in: %w",
			err,
		)
	}

	return transactionID, nil
}

func (r *StockInRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]StockInHistory, int64, error) {
	// Count menggunakan JOIN dan filter yang sama dengan query data.
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions st
		JOIN warehouses w
			ON w.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.type = 'IN'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR w.code ILIKE '%' || $1 || '%'
				OR w.name ILIKE '%' || $1 || '%'
			)
	`, search).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung stock in: %w", err)
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.destination_warehouse_id,
			w.code,
			w.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			COUNT(sti.id),
			st.created_at
		FROM stock_transactions st
		JOIN warehouses w
			ON w.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		LEFT JOIN stock_transaction_items sti
			ON sti.transaction_id = st.id
		WHERE st.type = 'IN'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR w.code ILIKE '%' || $1 || '%'
				OR w.name ILIKE '%' || $1 || '%'
			)
		GROUP BY
			st.id,
			st.transaction_number,
			st.status,
			st.destination_warehouse_id,
			w.code,
			w.name,
			st.created_by,
			u.name,
			st.reason,
			st.notes,
			st.created_at
		ORDER BY st.created_at DESC, st.id DESC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil stock in: %w", err)
	}
	defer rows.Close()

	results := make([]StockInHistory, 0)

	for rows.Next() {
		var item StockInHistory

		err := rows.Scan(
			&item.ID,
			&item.TransactionNumber,
			&item.Status,
			&item.DestinationWarehouseID,
			&item.WarehouseCode,
			&item.WarehouseName,
			&item.CreatedBy,
			&item.CreatedByName,
			&item.Reason,
			&item.Notes,
			&item.TotalItems,
			&item.CreatedAt,
		)
		if err != nil {
			return nil, 0, fmt.Errorf("gagal membaca stock in: %w", err)
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("gagal membaca hasil stock in: %w", err)
	}

	return results, total, nil
}

func (r *StockInRepository) FindByID(
	ctx context.Context,
	id int64,
) (*StockInDetail, error) {
	var detail StockInDetail

	// 1. Get transaction header.
	err := r.db.QueryRow(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.destination_warehouse_id,
			w.code,
			w.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			st.created_at
		FROM stock_transactions st
		JOIN warehouses w
			ON w.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.id = $1
			AND st.type = 'IN'
	`, id).Scan(
		&detail.ID,
		&detail.TransactionNumber,
		&detail.Status,
		&detail.DestinationWarehouseID,
		&detail.WarehouseCode,
		&detail.WarehouseName,
		&detail.CreatedBy,
		&detail.CreatedByName,
		&detail.Reason,
		&detail.Notes,
		&detail.CreatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}

		return nil, fmt.Errorf("gagal mengambil stock in detail: %w", err)
	}

	// 2. Get transaction items.
	rows, err := r.db.Query(ctx, `
		SELECT
			sti.id,
			sti.product_id,
			p.sku,
			p.name,
			u.symbol,
			sti.quantity
		FROM stock_transaction_items sti
		JOIN products p
			ON p.id = sti.product_id
		JOIN units u
			ON u.id = p.unit_id
		WHERE sti.transaction_id = $1
		ORDER BY sti.id ASC
	`, id)

	if err != nil {
		return nil, fmt.Errorf("gagal mengambil stock in items: %w", err)
	}
	defer rows.Close()

	detail.Items = make([]StockInDetailItem, 0)

	for rows.Next() {
		var item StockInDetailItem

		err := rows.Scan(
			&item.ID,
			&item.ProductID,
			&item.SKU,
			&item.ProductName,
			&item.UnitSymbol,
			&item.Quantity,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca stock in item: %w", err)
		}

		detail.Items = append(detail.Items, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("gagal membaca hasil stock in items: %w", err)
	}

	return &detail, nil
}
