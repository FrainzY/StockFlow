package repository

import (
	"context"
	"errors"
	"fmt"
	"sort"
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

func NewStockOutRepository(
	db *pgxpool.Pool,
	notificationRepo *NotificationRepository,
) *StockOutRepository {
	return &StockOutRepository{
		db:               db,
		notificationRepo: notificationRepo,
	}
}

var ErrInsufficientStock = errors.New("stok tidak mencukupi")

func (r *StockOutRepository) Create(
	ctx context.Context,
	params CreateStockOutParams,
) (int64, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("gagal memulai transaksi: %w", err)
	}

	defer tx.Rollback(ctx)

	// 1. Insert transaction header.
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

	// Sort items by ProductID to reduce deadlock risk.
	items := make([]StockOutItem, len(params.Items))
	copy(items, params.Items)

	sort.Slice(items, func(i, j int) bool {
		return items[i].ProductID < items[j].ProductID
	})

	// 2. Process each item.
	for _, item := range items {
		// 3. Lock product row to serialize stock changes for this product.
		var (
			minStock    decimal.Decimal
			productName string
			productSKU  string
		)

		err = tx.QueryRow(ctx, `
			SELECT min_stock, name, sku
			FROM products
			WHERE id = $1
			FOR UPDATE
		`, item.ProductID).Scan(
			&minStock,
			&productName,
			&productSKU,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal mengunci product ID %d: %w",
				item.ProductID,
				err,
			)
		}

		// 4. Get total stock across active warehouses before deduction.
		var totalStockBefore decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT COALESCE(SUM(i.quantity), 0)
			FROM inventory_stocks i
			JOIN warehouses w ON w.id = i.warehouse_id
			WHERE i.product_id = $1
				AND w.status = 'active'
		`, item.ProductID).Scan(&totalStockBefore)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menghitung total stok sebelum stock out: %w",
				err,
			)
		}

		// 5. Insert transaction item.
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

		// 6. Lock inventory row and get current balance.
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
					"stok tidak ditemukan untuk product ID %d",
					item.ProductID,
				)
			}

			return 0, fmt.Errorf("gagal mengunci inventory: %w", err)
		}

		// 7. Validate available stock.
		if currentBalance.LessThan(item.Quantity) {
			return 0, fmt.Errorf(
				"%w untuk product ID %d: tersedia %s, dibutuhkan %s",
				ErrInsufficientStock,
				item.ProductID,
				currentBalance.String(),
				item.Quantity.String(),
			)
		}

		// 8. Deduct inventory stock.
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

		// 9. Insert negative stock movement.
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

		// 10. Get total stock across active warehouses after deduction.
		var totalStockAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT COALESCE(SUM(i.quantity), 0)
			FROM inventory_stocks i
			JOIN warehouses w ON w.id = i.warehouse_id
			WHERE i.product_id = $1
				AND w.status = 'active'
		`, item.ProductID).Scan(&totalStockAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menghitung total stok setelah stock out: %w",
				err,
			)
		}

		// 11. Create low stock notification when crossing the threshold.
		if totalStockBefore.GreaterThanOrEqual(minStock) &&
			totalStockAfter.LessThan(minStock) {

			message := fmt.Sprintf(
				"Stok produk %s (%s) sekarang %s, berada di bawah batas minimum %s.",
				productName,
				productSKU,
				totalStockAfter.StringFixed(2),
				minStock.StringFixed(2),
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

	// 12. Create Stock Out notification.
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

	// 13. Commit transaction.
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

	// 1. Count total Stock Out transactions.
	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions st
		WHERE st.type = 'OUT'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR EXISTS (
					SELECT 1
					FROM warehouses w
					WHERE w.id = st.source_warehouse_id
						AND (
							w.code ILIKE '%' || $1 || '%'
							OR w.name ILIKE '%' || $1 || '%'
						)
				)
			)
	`, search).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung stock out: %w", err)
	}

	// 2. Get Stock Out history.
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

	var results []StockOutHistory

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
