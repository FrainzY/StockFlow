package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/shopspring/decimal"
)

type DashboardSummary struct {
	TotalProducts    int64  `json:"total_products"`
	TotalWarehouses  int64  `json:"total_warehouses"`
	TotalStock       string `json:"total_stock"`
	LowStockProducts int64  `json:"low_stock_products"`
	TotalStockIn     int64  `json:"total_stock_in"`
	TotalStockOut    int64  `json:"total_stock_out"`
	TotalAdjustments int64  `json:"total_adjustments"`
	TotalTransfers   int64  `json:"total_transfers"`
}

type LowStockProduct struct {
	ProductID    int64           `json:"product_id"`
	SKU          string          `json:"sku"`
	ProductName  string          `json:"product_name"`
	CategoryName string          `json:"category_name"`
	UnitSymbol   string          `json:"unit_symbol"`
	MinStock     decimal.Decimal `json:"min_stock"`
	CurrentStock decimal.Decimal `json:"current_stock"`
	Shortage     decimal.Decimal `json:"shortage"`
}

type RecentTransaction struct {
	ID                   int64     `json:"id"`
	TransactionNumber    string    `json:"transaction_number"`
	Type                 string    `json:"type"`
	Status               string    `json:"status"`
	SourceWarehouse      string    `json:"source_warehouse"`
	DestinationWarehouse *string   `json:"destination_warehouse"`
	CreatedBy            string    `json:"created_by"`
	Reason               string    `json:"reason"`
	CreatedAt            time.Time `json:"created_at"`
}

type DashboardRepository struct {
	db *pgxpool.Pool
}

func NewDashboardRepository(db *pgxpool.Pool) *DashboardRepository {
	return &DashboardRepository{
		db: db,
	}
}

func (r *DashboardRepository) GetSummary(
	ctx context.Context,
) (*DashboardSummary, error) {
	var summary DashboardSummary

	err := r.db.QueryRow(ctx, `
		SELECT
			(
				SELECT COUNT(*)
				FROM products
				WHERE LOWER(BTRIM(status)) = 'active'
			),
			(
				SELECT COUNT(*)
				FROM warehouses
				WHERE LOWER(BTRIM(status)) = 'active'
			),
			(
				SELECT COALESCE(SUM(i.quantity), 0)
				FROM inventory_stocks i
				JOIN warehouses w ON w.id = i.warehouse_id
				WHERE LOWER(BTRIM(w.status)) = 'active'
			),
			(
				SELECT COUNT(*)
				FROM (
					SELECT
						p.id,
						p.min_stock
					FROM products p
					LEFT JOIN inventory_stocks i
						ON i.product_id = p.id
					LEFT JOIN warehouses w
						ON w.id = i.warehouse_id
						AND LOWER(BTRIM(w.status)) = 'active'
					WHERE LOWER(BTRIM(p.status)) = 'active'
					GROUP BY p.id, p.min_stock
					HAVING COALESCE(
						SUM(
							CASE
								WHEN w.id IS NOT NULL THEN i.quantity
								ELSE 0
							END
						), 0
					) < p.min_stock
				) low_stock
			),
			(
				SELECT COUNT(*)
				FROM stock_transactions
				WHERE type = 'IN' AND status = 'POSTED'
			),
			(
				SELECT COUNT(*)
				FROM stock_transactions
				WHERE type = 'OUT' AND status = 'POSTED'
			),
			(
				SELECT COUNT(*)
				FROM stock_transactions
				WHERE type = 'ADJUSTMENT' AND status = 'POSTED'
			),
			(
				SELECT COUNT(*)
				FROM stock_transactions
				WHERE type = 'TRANSFER' AND status = 'POSTED'
			)
	`).Scan(
		&summary.TotalProducts,
		&summary.TotalWarehouses,
		&summary.TotalStock,
		&summary.LowStockProducts,
		&summary.TotalStockIn,
		&summary.TotalStockOut,
		&summary.TotalAdjustments,
		&summary.TotalTransfers,
	)

	if err != nil {
		return nil, fmt.Errorf(
			"gagal mengambil ringkasan dashboard: %w",
			err,
		)
	}

	return &summary, nil
}

func (r *DashboardRepository) FindLowStock(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]LowStockProduct, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM (
			SELECT p.id
			FROM products p
			JOIN categories c
				ON c.id = p.category_id
			JOIN units u
				ON u.id = p.unit_id
			LEFT JOIN inventory_stocks i
				ON i.product_id = p.id
			LEFT JOIN warehouses w
				ON w.id = i.warehouse_id
				AND LOWER(BTRIM(w.status)) = 'active'
			WHERE LOWER(BTRIM(p.status)) = 'active'
				AND (
					$1 = ''
					OR p.sku ILIKE '%' || $1 || '%'
					OR p.name ILIKE '%' || $1 || '%'
				)
			GROUP BY p.id, p.min_stock
			HAVING COALESCE(
				SUM(
					CASE
						WHEN w.id IS NOT NULL THEN i.quantity
						ELSE 0
					END
				), 0
			) < p.min_stock
		) low_stock
	`, search).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal menghitung produk low stock: %w",
			err,
		)
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			p.id,
			p.sku,
			p.name,
			c.name,
			u.symbol,
			p.min_stock,
			COALESCE(
				SUM(
					CASE
						WHEN w.id IS NOT NULL THEN i.quantity
						ELSE 0
					END
				), 0
			) AS current_stock,
			p.min_stock - COALESCE(
				SUM(
					CASE
						WHEN w.id IS NOT NULL THEN i.quantity
						ELSE 0
					END
				), 0
			) AS shortage
		FROM products p
		JOIN categories c
			ON c.id = p.category_id
		JOIN units u
			ON u.id = p.unit_id
		LEFT JOIN inventory_stocks i
			ON i.product_id = p.id
		LEFT JOIN warehouses w
			ON w.id = i.warehouse_id
			AND LOWER(BTRIM(w.status)) = 'active'
		WHERE LOWER(BTRIM(p.status)) = 'active'
			AND (
				$1 = ''
				OR p.sku ILIKE '%' || $1 || '%'
				OR p.name ILIKE '%' || $1 || '%'
			)
		GROUP BY
			p.id,
			p.sku,
			p.name,
			c.name,
			u.symbol,
			p.min_stock
		HAVING COALESCE(
			SUM(
				CASE
					WHEN w.id IS NOT NULL THEN i.quantity
					ELSE 0
				END
			), 0
		) < p.min_stock
		ORDER BY shortage DESC, p.name ASC, p.id ASC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal mengambil produk low stock: %w",
			err,
		)
	}
	defer rows.Close()

	products := make([]LowStockProduct, 0)

	for rows.Next() {
		var product LowStockProduct

		err := rows.Scan(
			&product.ProductID,
			&product.SKU,
			&product.ProductName,
			&product.CategoryName,
			&product.UnitSymbol,
			&product.MinStock,
			&product.CurrentStock,
			&product.Shortage,
		)
		if err != nil {
			return nil, 0, fmt.Errorf(
				"gagal membaca data produk low stock: %w",
				err,
			)
		}

		products = append(products, product)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf(
			"terjadi kesalahan saat membaca produk low stock: %w",
			err,
		)
	}

	return products, total, nil
}

func (r *DashboardRepository) FindRecentTransactions(
	ctx context.Context,
	limit, offset int,
) ([]RecentTransaction, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions
	`).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal menghitung transaksi terbaru: %w",
			err,
		)
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.type,
			st.status,
			COALESCE(sw.name, ''),
			dw.name,
			COALESCE(u.name, ''),
			COALESCE(st.reason, ''),
			st.created_at
		FROM stock_transactions st
		LEFT JOIN warehouses sw
			ON sw.id = st.source_warehouse_id
		LEFT JOIN warehouses dw
			ON dw.id = st.destination_warehouse_id
		LEFT JOIN users u
			ON u.id = st.created_by
		ORDER BY st.created_at DESC, st.id DESC
		LIMIT $1 OFFSET $2
	`, limit, offset)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal mengambil transaksi terbaru: %w",
			err,
		)
	}
	defer rows.Close()

	transactions := make([]RecentTransaction, 0)

	for rows.Next() {
		var transaction RecentTransaction

		err := rows.Scan(
			&transaction.ID,
			&transaction.TransactionNumber,
			&transaction.Type,
			&transaction.Status,
			&transaction.SourceWarehouse,
			&transaction.DestinationWarehouse,
			&transaction.CreatedBy,
			&transaction.Reason,
			&transaction.CreatedAt,
		)
		if err != nil {
			return nil, 0, fmt.Errorf(
				"gagal membaca data transaksi terbaru: %w",
				err,
			)
		}

		transactions = append(transactions, transaction)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf(
			"terjadi kesalahan saat membaca transaksi terbaru: %w",
			err,
		)
	}

	return transactions, total, nil
}
