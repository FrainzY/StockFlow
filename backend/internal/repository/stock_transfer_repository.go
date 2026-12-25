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

type StockTransferItem struct {
	ProductID int64
	Quantity  decimal.Decimal
}

type CreateStockTransferParams struct {
	TransactionNumber      string
	SourceWarehouseID      int64
	DestinationWarehouseID int64
	CreatedBy              int64
	Reason                 string
	Notes                  string
	Items                  []StockTransferItem
}

type StockTransferHistory struct {
	ID                       int64     `json:"id"`
	TransactionNumber        string    `json:"transaction_number"`
	Status                   string    `json:"status"`
	SourceWarehouseID        int64     `json:"source_warehouse_id"`
	SourceWarehouseCode      string    `json:"source_warehouse_code"`
	SourceWarehouseName      string    `json:"source_warehouse_name"`
	DestinationWarehouseID   int64     `json:"destination_warehouse_id"`
	DestinationWarehouseCode string    `json:"destination_warehouse_code"`
	DestinationWarehouseName string    `json:"destination_warehouse_name"`
	CreatedBy                int64     `json:"created_by"`
	CreatedByName            string    `json:"created_by_name"`
	Reason                   string    `json:"reason"`
	Notes                    string    `json:"notes"`
	TotalItems               int64     `json:"total_items"`
	CreatedAt                time.Time `json:"created_at"`
}

type StockTransferDetail struct {
	StockTransferHistory
	Items []StockTransferDetailItem `json:"items"`
}

type StockTransferDetailItem struct {
	ID          int64           `json:"id"`
	ProductID   int64           `json:"product_id"`
	SKU         string          `json:"sku"`
	ProductName string          `json:"product_name"`
	UnitSymbol  string          `json:"unit_symbol"`
	Quantity    decimal.Decimal `json:"quantity"`
}

type StockTransferRepository struct {
	db               *pgxpool.Pool
	notificationRepo *NotificationRepository
}

func NewStockTransferRepository(
	db *pgxpool.Pool,
	notificationRepo *NotificationRepository,
) *StockTransferRepository {
	return &StockTransferRepository{
		db:               db,
		notificationRepo: notificationRepo,
	}
}

var (
	ErrTransferInsufficientStock = errors.New("stok tidak mencukupi")

	ErrTransferWarehouseNotFound = errors.New("warehouse tidak ditemukan")
	ErrTransferWarehouseInactive = errors.New("warehouse tidak aktif")
	ErrTransferProductNotFound   = errors.New("produk tidak ditemukan")
	ErrTransferProductInactive   = errors.New("produk tidak aktif")
	ErrTransferSameWarehouse     = errors.New("warehouse sumber dan tujuan tidak boleh sama")
)

func (r *StockTransferRepository) Create(
	ctx context.Context,
	params CreateStockTransferParams,
) (int64, error) {
	if params.SourceWarehouseID == params.DestinationWarehouseID {
		return 0, ErrTransferSameWarehouse
	}

	tx, err := r.db.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("gagal memulai transaksi: %w", err)
	}

	defer tx.Rollback(context.Background())

	// 1. Sort warehouse IDs to ensure deterministic lock ordering.
	warehouseIDs := []int64{
		params.SourceWarehouseID,
		params.DestinationWarehouseID,
	}

	sort.Slice(warehouseIDs, func(i, j int) bool {
		return warehouseIDs[i] < warehouseIDs[j]
	})

	// 2. Lock and validate both warehouses.
	for _, warehouseID := range warehouseIDs {
		var status string

		err = tx.QueryRow(ctx, `
			SELECT status
			FROM warehouses
			WHERE id = $1
			FOR UPDATE
		`, warehouseID).Scan(&status)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return 0, ErrTransferWarehouseNotFound
			}

			return 0, fmt.Errorf(
				"gagal mengunci warehouse ID %d: %w",
				warehouseID,
				err,
			)
		}

		if !strings.EqualFold(strings.TrimSpace(status), "active") {
			return 0, ErrTransferWarehouseInactive
		}
	}

	// 3. Sort items to ensure deterministic product lock ordering.
	items := append([]StockTransferItem(nil), params.Items...)

	sort.Slice(items, func(i, j int) bool {
		return items[i].ProductID < items[j].ProductID
	})

	// 4. Lock and validate all products.
	for _, item := range items {
		var status string

		err = tx.QueryRow(ctx, `
			SELECT status
			FROM products
			WHERE id = $1
			FOR UPDATE
		`, item.ProductID).Scan(&status)

		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				return 0, ErrTransferProductNotFound
			}

			return 0, fmt.Errorf(
				"gagal mengunci product ID %d: %w",
				item.ProductID,
				err,
			)
		}

		if !strings.EqualFold(strings.TrimSpace(status), "active") {
			return 0, ErrTransferProductInactive
		}
	}

	// 5. Insert transaction header.
	var transactionID int64

	err = tx.QueryRow(ctx, `
		INSERT INTO stock_transactions (
			transaction_number,
			type,
			status,
			source_warehouse_id,
			destination_warehouse_id,
			created_by,
			reason,
			notes
		)
		VALUES (
			$1, 'TRANSFER', 'POSTED', $2, $3, $4,
			NULLIF($5, ''), NULLIF($6, '')
		)
		RETURNING id
	`,
		params.TransactionNumber,
		params.SourceWarehouseID,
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

	// 6. Process each product.
	for _, item := range items {
		// Ensure inventory rows exist in both warehouses.
		for _, warehouseID := range warehouseIDs {
			_, err = tx.Exec(ctx, `
				INSERT INTO inventory_stocks (
					product_id,
					warehouse_id,
					quantity
				)
				VALUES ($1, $2, 0)
				ON CONFLICT (product_id, warehouse_id) DO NOTHING
			`,
				item.ProductID,
				warehouseID,
			)

			if err != nil {
				return 0, fmt.Errorf(
					"gagal menyiapkan inventory: %w",
					err,
				)
			}
		}

		// Lock both inventory rows in deterministic order.
		balances := make(map[int64]decimal.Decimal, 2)

		for _, warehouseID := range warehouseIDs {
			var balance decimal.Decimal

			err = tx.QueryRow(ctx, `
				SELECT quantity
				FROM inventory_stocks
				WHERE product_id = $1
					AND warehouse_id = $2
				FOR UPDATE
			`,
				item.ProductID,
				warehouseID,
			).Scan(&balance)

			if err != nil {
				return 0, fmt.Errorf(
					"gagal mengunci inventory: %w",
					err,
				)
			}

			balances[warehouseID] = balance
		}

		sourceBalance := balances[params.SourceWarehouseID]

		// Validate source stock.
		if sourceBalance.LessThan(item.Quantity) {
			return 0, fmt.Errorf(
				"%w untuk product ID %d: tersedia %s, dibutuhkan %s",
				ErrTransferInsufficientStock,
				item.ProductID,
				sourceBalance.String(),
				item.Quantity.String(),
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
			return 0, fmt.Errorf(
				"gagal menyimpan transaction item: %w",
				err,
			)
		}

		// Deduct source inventory.
		var sourceBalanceAfter decimal.Decimal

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
		).Scan(&sourceBalanceAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal mengurangi stok warehouse asal: %w",
				err,
			)
		}

		// Add destination inventory.
		var destinationBalanceAfter decimal.Decimal

		err = tx.QueryRow(ctx, `
			UPDATE inventory_stocks
			SET
				quantity = quantity + $1,
				updated_at = NOW()
			WHERE product_id = $2
				AND warehouse_id = $3
			RETURNING quantity
		`,
			item.Quantity,
			item.ProductID,
			params.DestinationWarehouseID,
		).Scan(&destinationBalanceAfter)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menambahkan stok warehouse tujuan: %w",
				err,
			)
		}

		// Insert negative movement for source warehouse.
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
			sourceBalanceAfter,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan movement warehouse asal: %w",
				err,
			)
		}

		// Insert positive movement for destination warehouse.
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
			destinationBalanceAfter,
		)

		if err != nil {
			return 0, fmt.Errorf(
				"gagal menyimpan movement warehouse tujuan: %w",
				err,
			)
		}
	}

	// 7. Create Stock Transfer notification.
	err = r.notificationRepo.CreateForAdminsAndManagers(
		ctx,
		tx,
		params.CreatedBy,
		"Stock Transfer Baru",
		fmt.Sprintf(
			"Transaksi stock transfer %s berhasil dibuat.",
			params.TransactionNumber,
		),
		"STOCK_TRANSFER",
		"STOCK_TRANSFER",
		transactionID,
	)

	if err != nil {
		return 0, fmt.Errorf(
			"gagal membuat notifikasi stock transfer: %w",
			err,
		)
	}

	// 8. Commit transaction.
	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf(
			"gagal commit stock transfer: %w",
			err,
		)
	}

	return transactionID, nil
}

func (r *StockTransferRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]StockTransferHistory, int64, error) {
	var total int64

	// 1. Count total Stock Transfer transactions.
	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM stock_transactions st
		JOIN warehouses source
			ON source.id = st.source_warehouse_id
		JOIN warehouses destination
			ON destination.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.type = 'TRANSFER'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR source.code ILIKE '%' || $1 || '%'
				OR source.name ILIKE '%' || $1 || '%'
				OR destination.code ILIKE '%' || $1 || '%'
				OR destination.name ILIKE '%' || $1 || '%'
			)
	`, search).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung stock transfer: %w", err)
	}

	// 2. Get Stock Transfer history.
	rows, err := r.db.Query(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
			source.code,
			source.name,
			st.destination_warehouse_id,
			destination.code,
			destination.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			COUNT(sti.id),
			st.created_at
		FROM stock_transactions st
		JOIN warehouses source
			ON source.id = st.source_warehouse_id
		JOIN warehouses destination
			ON destination.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		LEFT JOIN stock_transaction_items sti
			ON sti.transaction_id = st.id
		WHERE st.type = 'TRANSFER'
			AND (
				st.transaction_number ILIKE '%' || $1 || '%'
				OR source.code ILIKE '%' || $1 || '%'
				OR source.name ILIKE '%' || $1 || '%'
				OR destination.code ILIKE '%' || $1 || '%'
				OR destination.name ILIKE '%' || $1 || '%'
			)
		GROUP BY
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
			source.code,
			source.name,
			st.destination_warehouse_id,
			destination.code,
			destination.name,
			st.created_by,
			u.name,
			st.reason,
			st.notes,
			st.created_at
		ORDER BY st.created_at DESC, st.id DESC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)

	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil stock transfer: %w", err)
	}
	defer rows.Close()

	results := make([]StockTransferHistory, 0)

	for rows.Next() {
		var item StockTransferHistory

		err := rows.Scan(
			&item.ID,
			&item.TransactionNumber,
			&item.Status,
			&item.SourceWarehouseID,
			&item.SourceWarehouseCode,
			&item.SourceWarehouseName,
			&item.DestinationWarehouseID,
			&item.DestinationWarehouseCode,
			&item.DestinationWarehouseName,
			&item.CreatedBy,
			&item.CreatedByName,
			&item.Reason,
			&item.Notes,
			&item.TotalItems,
			&item.CreatedAt,
		)

		if err != nil {
			return nil, 0, fmt.Errorf("gagal membaca stock transfer: %w", err)
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("gagal membaca hasil stock transfer: %w", err)
	}

	return results, total, nil
}

func (r *StockTransferRepository) FindByID(
	ctx context.Context,
	id int64,
) (*StockTransferDetail, error) {
	var detail StockTransferDetail

	// 1. Get transaction header.
	err := r.db.QueryRow(ctx, `
		SELECT
			st.id,
			st.transaction_number,
			st.status,
			st.source_warehouse_id,
			source.code,
			source.name,
			st.destination_warehouse_id,
			destination.code,
			destination.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			(
				SELECT COUNT(*)
				FROM stock_transaction_items sti
				WHERE sti.transaction_id = st.id
			),
			st.created_at
		FROM stock_transactions st
		JOIN warehouses source
			ON source.id = st.source_warehouse_id
		JOIN warehouses destination
			ON destination.id = st.destination_warehouse_id
		JOIN users u
			ON u.id = st.created_by
		WHERE st.id = $1
			AND st.type = 'TRANSFER'
	`, id).Scan(
		&detail.ID,
		&detail.TransactionNumber,
		&detail.Status,
		&detail.SourceWarehouseID,
		&detail.SourceWarehouseCode,
		&detail.SourceWarehouseName,
		&detail.DestinationWarehouseID,
		&detail.DestinationWarehouseCode,
		&detail.DestinationWarehouseName,
		&detail.CreatedBy,
		&detail.CreatedByName,
		&detail.Reason,
		&detail.Notes,
		&detail.TotalItems,
		&detail.CreatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}

		return nil, fmt.Errorf("gagal mengambil stock transfer detail: %w", err)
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
		return nil, fmt.Errorf("gagal mengambil stock transfer items: %w", err)
	}
	defer rows.Close()

	detail.Items = make([]StockTransferDetailItem, 0)

	for rows.Next() {
		var item StockTransferDetailItem

		err := rows.Scan(
			&item.ID,
			&item.ProductID,
			&item.SKU,
			&item.ProductName,
			&item.UnitSymbol,
			&item.Quantity,
		)

		if err != nil {
			return nil, fmt.Errorf("gagal membaca stock transfer item: %w", err)
		}

		detail.Items = append(detail.Items, item)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("gagal membaca hasil stock transfer items: %w", err)
	}

	return &detail, nil
}
