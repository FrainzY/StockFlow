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

type StockOutItem struct {
	ProductID int64
	Quantity  decimal.Decimal
}

type CreateStockOutParams struct {
	TransactionNumber string
	SourceWarehouseID int64
	CreatedBy         int64
	Reason            string
	Notes             string
	Items             []StockOutItem
}

type StockOutHistory struct {
	ID                int64     `json:"id"`
	TransactionNumber string    `json:"transaction_number"`
	Status            string    `json:"status"`
	SourceWarehouseID int64     `json:"source_warehouse_id"`
	WarehouseCode     string    `json:"warehouse_code"`
	WarehouseName     string    `json:"warehouse_name"`
	CreatedBy         int64     `json:"created_by"`
	CreatedByName     string    `json:"created_by_name"`
	Reason            string    `json:"reason"`
	Notes             string    `json:"notes"`
	TotalItems        int64     `json:"total_items"`
	CreatedAt         time.Time `json:"created_at"`
}

type StockOutDetail struct {
	ID                int64                `json:"id"`
	TransactionNumber string               `json:"transaction_number"`
	Status            string               `json:"status"`
	SourceWarehouseID int64                `json:"source_warehouse_id"`
	WarehouseCode     string               `json:"warehouse_code"`
	WarehouseName     string               `json:"warehouse_name"`
	CreatedBy         int64                `json:"created_by"`
	CreatedByName     string               `json:"created_by_name"`
	Reason            string               `json:"reason"`
	Notes             string               `json:"notes"`
	CreatedAt         time.Time            `json:"created_at"`
	Items             []StockOutDetailItem `json:"items"`
}

type StockOutDetailItem struct {
	ID          int64           `json:"id"`
	ProductID   int64           `json:"product_id"`
	SKU         string          `json:"sku"`
	ProductName string          `json:"product_name"`
	UnitSymbol  string          `json:"unit_symbol"`
	Quantity    decimal.Decimal `json:"quantity"`
}

type StockOutRepository struct {
	db               *pgxpool.Pool
	notificationRepo *NotificationRepository
}

var (
	ErrStockOutInsufficientStock = errors.New("stok tidak mencukupi")

	ErrStockOutWarehouseNotFound = errors.New("warehouse sumber tidak ditemukan")
	ErrStockOutWarehouseInactive = errors.New("warehouse sumber tidak aktif")
	ErrStockOutProductNotFound   = errors.New("produk tidak ditemukan")
	ErrStockOutProductInactive   = errors.New("produk tidak aktif")
)

func NewStockOutRepository(
	db *pgxpool.Pool,
	notificationRepo *NotificationRepository,
) *StockOutRepository {
	return &StockOutRepository{
		db:               db,
		notificationRepo: notificationRepo,
	}
}

func (r *StockOutRepository) Create(
	ctx context.Context,
	params CreateStockOutParams,
) (int64, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("gagal memulai transaksi: %w", err)
	}

	defer tx.Rollback(context.Background())

	// 1. Lock and validate source warehouse.
	var warehouseStatus string

	err = tx.QueryRow(ctx, `
		SELECT status
		FROM warehouses
		WHERE id = $1
		FOR UPDATE
	`, params.SourceWarehouseID).Scan(&warehouseStatus)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return 0, ErrStockOutWarehouseNotFound
		}

		return 0, fmt.Errorf("gagal mengunci warehouse sumber: %w", err)
	}

	if !strings.EqualFold(strings.TrimSpace(warehouseStatus), "active") {
		return 0, ErrStockOutWarehouseInactive
	}

	// 2. Sort items to ensure consistent product lock order.
	items := append([]StockOutItem(nil), params.Items...)

	sort.Slice(items, func(i, j int) bool {
		return items[i].ProductID < items[j].ProductID
	})

	// 3. Lock and validate all products before processing stock.
	type lockedProduct struct {
		minStock decimal.Decimal
		name     string
		sku      string
	}

	products := make(map[int64]lockedProduct, len(items))

	for _, item := range items {
		var (
			product lockedProduct
			status  string
		)

		err = tx.QueryRow(ctx, `
			SELECT min_stock, name, sku, status
			FROM products
			WHERE id = $1
			FOR UPDATE
		`, item.ProductID).Scan(
			&product.minStock,
			&product.name,
			&product.sku,
			&status,
		)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return 0, ErrStockOutProductNotFound
			}

			return 0, fmt.Errorf(
				"gagal mengunci product ID %d: %w",
				item.ProductID,
				err,
			)
		}

		if !strings.EqualFold(strings.TrimSpace(status), "active") {
			return 0, ErrStockOutProductInactive
		}

		products[item.ProductID] = product
	}

	// 4. Insert transaction header.
	var transactionID int64

	err = tx.QueryRow(ctx, `
		INSERT INTO stock_transactions (
			transaction_number,
			type,
			status,
			source_warehouse_id,
			created_by,
			reason,
			notes
		)
		VALUES ($1, 'OUT', 'POSTED', $2, $3, NULLIF($4, ''), NULLIF($5, ''))
		RETURNING id
	`,
		params.TransactionNumber,
		params.SourceWarehouseID,
		params.CreatedBy,
		params.Reason,
		params.Notes,
	).Scan(&transactionID)

	if err != nil {
		return 0, fmt.Errorf("gagal menyimpan transaction header: %w", err)
	}

	// 5. Process each item.
	for _, item := range items {
		product := products[item.ProductID]

		// Get total stock across active warehouses before deduction.
		var totalStockBefore decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT COALESCE(SUM(i.quantity), 0)
			FROM inventory_stocks i
			JOIN warehouses w ON w.id = i.warehouse_id
			WHERE i.product_id = $1
				AND LOWER(BTRIM(w.status)) = 'active'
		`, item.ProductID).Scan(&totalStockBefore)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menghitung total stok sebelum stock out: %w",
				err,
			)
		}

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
			return 0, fmt.Errorf("gagal menyimpan transaction item: %w", err)
		}

		// Lock inventory row and get current balance.
		var currentBalance decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT quantity
			FROM inventory_stocks
			WHERE product_id = $1
				AND warehouse_id = $2
			FOR UPDATE
		`,
			item.ProductID,
			params.SourceWarehouseID,
		).Scan(&currentBalance)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return 0, fmt.Errorf(
					"%w untuk product ID %d: stok belum tersedia",
					ErrStockOutInsufficientStock,
					item.ProductID,
				)
			}

			return 0, fmt.Errorf("gagal mengunci inventory: %w", err)
		}

		// Validate available stock.
		if currentBalance.LessThan(item.Quantity) {
			return 0, fmt.Errorf(
				"%w untuk product ID %d: tersedia %s, dibutuhkan %s",
				ErrStockOutInsufficientStock,
				item.ProductID,
				currentBalance.String(),
				item.Quantity.String(),
			)
		}

		// Deduct inventory stock.
		var balanceAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			UPDATE inventory_stocks
			SET
				quantity = quantity - $1,
				updated_at = NOW()
			WHERE product_id = $2
				AND warehouse_id = $3
			RETURNING quantity
		`,
			item.Quantity,
			item.ProductID,
			params.SourceWarehouseID,
		).Scan(&balanceAfter)

		if err != nil {
			return 0, fmt.Errorf("gagal mengurangi inventory: %w", err)
		}

		// Insert negative stock movement.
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
			params.SourceWarehouseID,
			item.Quantity.Neg(),
			balanceAfter,
		)

		if err != nil {
			return 0, fmt.Errorf("gagal menyimpan stock movement: %w", err)
		}

		// Get total stock across active warehouses after deduction.
		var totalStockAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT COALESCE(SUM(i.quantity), 0)
			FROM inventory_stocks i
			JOIN warehouses w ON w.id = i.warehouse_id
			WHERE i.product_id = $1
				AND LOWER(BTRIM(w.status)) = 'active'
		`, item.ProductID).Scan(&totalStockAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menghitung total stok setelah stock out: %w",
				err,
			)
		}

		// Create low stock notification when crossing the threshold.
		if totalStockBefore.GreaterThanOrEqual(product.minStock) &&
			totalStockAfter.LessThan(product.minStock) {

			message := fmt.Sprintf(
				"Stok produk %s (%s) sekarang %s, berada di bawah batas minimum %s.",
				product.name,
				product.sku,
				totalStockAfter.StringFixed(2),
				product.minStock.StringFixed(2),
			)

			err = r.notificationRepo.CreateForAdminsAndManagers(
				ctx,
				tx,
				params.CreatedBy,
				"Stok Menipis",
				message,
				"LOW_STOCK",
				"PRODUCT",
				item.ProductID,
			)

			if err != nil {
				return 0, fmt.Errorf(
					"gagal membuat notifikasi low stock: %w",
					err,
				)
			}
		}
	}

	// 6. Create Stock Out notification.
	err = r.notificationRepo.CreateForAdminsAndManagers(
		ctx,
		tx,
		params.CreatedBy,
		"Stock Out Baru",
		fmt.Sprintf(
			"Transaksi stock out %s berhasil dibuat.",
			params.TransactionNumber,
		),
		"STOCK_OUT",
		"STOCK_OUT",
		transactionID,
	)

	if err != nil {
		return 0, fmt.Errorf("gagal membuat notifikasi stock out: %w", err)
	}

	// 7. Commit transaction.
	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf("gagal commit stock out: %w", err)
	}

	return transactionID, nil
}

func (r *StockOutRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]StockOutHistory, int64, error) {
	var total int64

	// Count uses the same JOINs and filters as the data query.
	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions st
		JOIN warehouses w
			ON w.id = st.source_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.type = 'OUT'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR w.code ILIKE '%' || $1 || '%'
				OR w.name ILIKE '%' || $1 || '%'
			)
	`, search).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung stock out: %w", err)
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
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
			ON w.id = st.source_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		LEFT JOIN stock_transaction_items sti
			ON sti.transaction_id = st.id
		WHERE st.type = 'OUT'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR w.code ILIKE '%' || $1 || '%'
				OR w.name ILIKE '%' || $1 || '%'
			)
		GROUP BY
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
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
		return nil, 0, fmt.Errorf("gagal mengambil stock out: %w", err)
	}
	defer rows.Close()

	results := make([]StockOutHistory, 0)

	for rows.Next() {
		var item StockOutHistory

		err := rows.Scan(
			&item.ID,
			&item.TransactionNumber,
			&item.Status,
			&item.SourceWarehouseID,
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
			return nil, 0, fmt.Errorf("gagal membaca stock out: %w", err)
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("gagal membaca hasil stock out: %w", err)
	}

	return results, total, nil
}

func (r *StockOutRepository) FindByID(
	ctx context.Context,
	id int64,
) (*StockOutDetail, error) {
	var detail StockOutDetail

	// 1. Get transaction header.
	err := r.db.QueryRow(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
			w.code,
			w.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			st.created_at
		FROM stock_transactions st
		JOIN warehouses w
			ON w.id = st.source_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.id = $1
			AND st.type = 'OUT'
	`, id).Scan(
		&detail.ID,
		&detail.TransactionNumber,
		&detail.Status,
		&detail.SourceWarehouseID,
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

		return nil, fmt.Errorf("gagal mengambil stock out detail: %w", err)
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
		return nil, fmt.Errorf("gagal mengambil stock out items: %w", err)
	}
	defer rows.Close()

	detail.Items = make([]StockOutDetailItem, 0)

	for rows.Next() {
		var item StockOutDetailItem

		err := rows.Scan(
			&item.ID,
			&item.ProductID,
			&item.SKU,
			&item.ProductName,
			&item.UnitSymbol,
			&item.Quantity,
		)
		if err != nil {
			return nil, fmt.Errorf("gagal membaca stock out item: %w", err)
		}

		detail.Items = append(detail.Items, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("gagal membaca hasil stock out items: %w", err)
	}

	return &detail, nil
}
