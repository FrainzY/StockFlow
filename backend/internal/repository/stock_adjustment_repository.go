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

var ErrAdjustmentInsufficientStock = errors.New("stok tidak mencukupi")

type StockAdjustmentItem struct {
	ProductID      int64
	ActualQuantity decimal.Decimal
}

type CreateStockAdjustmentParams struct {
	TransactionNumber string
	WarehouseID       int64
	CreatedBy         int64
	Reason            string
	Notes             string
	Items             []StockAdjustmentItem
}

type StockAdjustmentHistory struct {
	ID                int64     `json:"id"`
	TransactionNumber string    `json:"transaction_number"`
	Status            string    `json:"status"`
	WarehouseID       int64     `json:"warehouse_id"`
	WarehouseCode     string    `json:"warehouse_code"`
	WarehouseName     string    `json:"warehouse_name"`
	CreatedBy         int64     `json:"created_by"`
	CreatedByName     string    `json:"created_by_name"`
	Reason            string    `json:"reason"`
	Notes             string    `json:"notes"`
	TotalItems        int64     `json:"total_items"`
	CreatedAt         time.Time `json:"created_at"`
}

type StockAdjustmentDetail struct {
	ID                int64                       `json:"id"`
	TransactionNumber string                      `json:"transaction_number"`
	Status            string                      `json:"status"`
	WarehouseID       int64                       `json:"warehouse_id"`
	WarehouseCode     string                      `json:"warehouse_code"`
	WarehouseName     string                      `json:"warehouse_name"`
	CreatedBy         int64                       `json:"created_by"`
	CreatedByName     string                      `json:"created_by_name"`
	Reason            string                      `json:"reason"`
	Notes             string                      `json:"notes"`
	CreatedAt         time.Time                   `json:"created_at"`
	Items             []StockAdjustmentDetailItem `json:"items"`
}

type StockAdjustmentDetailItem struct {
	ID             int64           `json:"id"`
	ProductID      int64           `json:"product_id"`
	SKU            string          `json:"sku"`
	ProductName    string          `json:"product_name"`
	UnitSymbol     string          `json:"unit_symbol"`
	QuantityChange decimal.Decimal `json:"quantity_change"`
	BalanceAfter   decimal.Decimal `json:"balance_after"`
	ActualQuantity decimal.Decimal `json:"actual_quantity"`
}

type StockAdjustmentRepository struct {
	db               *pgxpool.Pool
	notificationRepo *NotificationRepository
}

var ErrAdjustmentNoChanges = errors.New("tidak ada perubahan stok pada adjustment")

func NewStockAdjustmentRepository(
	db *pgxpool.Pool,
	notificationRepo *NotificationRepository,
) *StockAdjustmentRepository {
	return &StockAdjustmentRepository{
		db:               db,
		notificationRepo: notificationRepo,
	}
}

func (r *StockAdjustmentRepository) Create(
	ctx context.Context,
	params CreateStockAdjustmentParams,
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
		VALUES ($1, 'ADJUSTMENT', 'POSTED', $2, $3, NULLIF($4, ''), NULLIF($5, ''))
		RETURNING id
	`,
		params.TransactionNumber,
		params.WarehouseID,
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

	// 2. Sort items to ensure deterministic lock ordering.
	items := append([]StockAdjustmentItem(nil), params.Items...)

	sort.Slice(items, func(i, j int) bool {
		return items[i].ProductID < items[j].ProductID
	})

	changedItems := 0

	// 3. Process each item.
	for _, item := range items {
		// 4. Lock product row and get minimum stock.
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

		// 5. Get total stock across active warehouses before adjustment.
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
				"gagal menghitung total stok sebelum adjustment: %w",
				err,
			)
		}

		// 6. Ensure inventory row exists.
		_, err = tx.Exec(ctx, `
			INSERT INTO inventory_stocks (
				product_id,
				warehouse_id,
				quantity
			)
			VALUES ($1, $2, 0)
			ON CONFLICT (product_id, warehouse_id)
			DO NOTHING
		`,
			item.ProductID,
			params.WarehouseID,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyiapkan inventory: %w",
				err,
			)
		}

		// 7. Lock and get current balance.
		var currentBalance decimal.Decimal

		err = tx.QueryRow(ctx, `
			SELECT quantity
			FROM inventory_stocks
			WHERE product_id = $1
				AND warehouse_id = $2
			FOR UPDATE
		`,
			item.ProductID,
			params.WarehouseID,
		).Scan(&currentBalance)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal mengambil saldo inventory: %w",
				err,
			)
		}

		// 8. Calculate adjustment difference.
		difference := item.ActualQuantity.Sub(currentBalance)

		if difference.IsZero() {
			continue
		}

		changedItems++

		// 9. Insert transaction item.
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
			difference.Abs(),
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan transaction item: %w",
				err,
			)
		}

		// 10. Update inventory balance.
		var balanceAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			UPDATE inventory_stocks
			SET
				quantity = $1,
				updated_at = NOW()
			WHERE product_id = $2
				AND warehouse_id = $3
			RETURNING quantity
		`,
			item.ActualQuantity,
			item.ProductID,
			params.WarehouseID,
		).Scan(&balanceAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal memperbarui inventory: %w",
				err,
			)
		}

		// 11. Insert stock movement.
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
			params.WarehouseID,
			difference,
			balanceAfter,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan stock movement: %w",
				err,
			)
		}

		// 12. Get total stock across active warehouses after adjustment.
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
				"gagal menghitung total stok setelah adjustment: %w",
				err,
			)
		}

		// 13. Create low stock notification when crossing the threshold.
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

	// 14. Ensure at least one item was changed.
	if changedItems == 0 {
		return 0, ErrAdjustmentNoChanges
	}

	// 15. Create Stock Adjustment notification.
	err = r.notificationRepo.CreateForAdminsAndManagers(
		ctx,
		tx,
		params.CreatedBy,
		"Penyesuaian Stok Baru",
		fmt.Sprintf(
			"Transaksi stock adjustment %s berhasil dibuat.",
			params.TransactionNumber,
		),
		"STOCK_ADJUSTMENT",
		"STOCK_ADJUSTMENT",
		transactionID,
	)

	if err != nil {
		return 0, fmt.Errorf(
			"gagal membuat notifikasi stock adjustment: %w",
			err,
		)
	}

	// 16. Commit transaction.
	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf(
			"gagal commit stock adjustment: %w",
			err,
		)
	}

	return transactionID, nil
}

func (r *StockAdjustmentRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]StockAdjustmentHistory, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions st
		WHERE st.type = 'ADJUSTMENT'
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
		return nil, 0, fmt.Errorf(
			"gagal menghitung stock adjustment: %w",
			err,
		)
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
		WHERE st.type = 'ADJUSTMENT'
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
		return nil, 0, fmt.Errorf(
			"gagal mengambil stock adjustment: %w",
			err,
		)
	}
	defer rows.Close()

	var results []StockAdjustmentHistory

	for rows.Next() {
		var item StockAdjustmentHistory

		err := rows.Scan(
			&item.ID,
			&item.TransactionNumber,
			&item.Status,
			&item.WarehouseID,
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
			return nil, 0, fmt.Errorf(
				"gagal membaca stock adjustment: %w",
				err,
			)
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf(
			"gagal membaca hasil stock adjustment: %w",
			err,
		)
	}

	return results, total, nil
}

func (r *StockAdjustmentRepository) FindByID(
	ctx context.Context,
	id int64,
) (*StockAdjustmentDetail, error) {
	var detail StockAdjustmentDetail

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
			AND st.type = 'ADJUSTMENT'
	`, id).Scan(
		&detail.ID,
		&detail.TransactionNumber,
		&detail.Status,
		&detail.WarehouseID,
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

		return nil, fmt.Errorf(
			"gagal mengambil stock adjustment detail: %w",
			err,
		)
	}

	// 2. Get transaction items and stock movements.
	rows, err := r.db.Query(ctx, `
		SELECT
			sti.id,
			sti.product_id,
			p.sku,
			p.name,
			u.symbol,
			sm.quantity_change,
			sm.balance_after
		FROM stock_transaction_items sti
		JOIN products p
			ON p.id = sti.product_id
		JOIN units u
			ON u.id = p.unit_id
		JOIN stock_movements sm
			ON sm.transaction_id = sti.transaction_id
			AND sm.product_id = sti.product_id
			AND sm.warehouse_id = $2
		WHERE sti.transaction_id = $1
		ORDER BY sti.id ASC
	`,
		id,
		detail.WarehouseID,
	)

	if err != nil {
		return nil, fmt.Errorf(
			"gagal mengambil stock adjustment items: %w",
			err,
		)
	}
	defer rows.Close()

	detail.Items = make([]StockAdjustmentDetailItem, 0)

	for rows.Next() {
		var item StockAdjustmentDetailItem

		err := rows.Scan(
			&item.ID,
			&item.ProductID,
			&item.SKU,
			&item.ProductName,
			&item.UnitSymbol,
			&item.QuantityChange,
			&item.BalanceAfter,
		)

		if err != nil {
			return nil, fmt.Errorf(
				"gagal membaca stock adjustment item: %w",
				err,
			)
		}

		item.ActualQuantity = item.BalanceAfter

		detail.Items = append(detail.Items, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf(
			"gagal membaca hasil stock adjustment items: %w",
			err,
		)
	}

	return &detail, nil
}
