package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type TransactionHistory struct {
	ID                       int64     `json:"id"`
	TransactionNumber        string    `json:"transaction_number"`
	Type                     string    `json:"type"`
	Status                   string    `json:"status"`
	SourceWarehouseID        *int64    `json:"source_warehouse_id"`
	SourceWarehouseCode      *string   `json:"source_warehouse_code"`
	SourceWarehouseName      *string   `json:"source_warehouse_name"`
	DestinationWarehouseID   *int64    `json:"destination_warehouse_id"`
	DestinationWarehouseCode *string   `json:"destination_warehouse_code"`
	DestinationWarehouseName *string   `json:"destination_warehouse_name"`
	CreatedBy                int64     `json:"created_by"`
	CreatedByName            string    `json:"created_by_name"`
	Reason                   string    `json:"reason"`
	Notes                    string    `json:"notes"`
	TotalItems               int64     `json:"total_items"`
	CreatedAt                time.Time `json:"created_at"`
}

type TransactionRepository struct {
	db *pgxpool.Pool
}

func NewTransactionRepository(db *pgxpool.Pool) *TransactionRepository {
	return &TransactionRepository{
		db: db,
	}
}

func (r *TransactionRepository) FindAll(
	ctx context.Context,
	page int,
	limit int,
	search string,
	transactionType string,
) ([]TransactionHistory, int64, error) {
	offset := (page - 1) * limit

	query := `
		SELECT
			st.id,
			st.transaction_number,
			st.type,
			st.status,
			st.source_warehouse_id,
			sw.code,
			sw.name,
			st.destination_warehouse_id,
			dw.code,
			dw.name,
			st.created_by,
			u.name,
			COALESCE(st.reason, ''),
			COALESCE(st.notes, ''),
			COUNT(sti.id),
			st.created_at
		FROM stock_transactions st
		LEFT JOIN warehouses sw
			ON sw.id = st.source_warehouse_id
		LEFT JOIN warehouses dw
			ON dw.id = st.destination_warehouse_id
		INNER JOIN users u
			ON u.id = st.created_by
		LEFT JOIN stock_transaction_items sti
			ON sti.transaction_id = st.id
		WHERE
			($1 = '' OR
				st.transaction_number ILIKE '%' || $1 || '%' OR
				sw.code ILIKE '%' || $1 || '%' OR
				sw.name ILIKE '%' || $1 || '%' OR
				dw.code ILIKE '%' || $1 || '%' OR
				dw.name ILIKE '%' || $1 || '%')
			AND ($2 = '' OR st.type = $2)
		GROUP BY
			st.id,
			sw.code,
			sw.name,
			dw.code,
			dw.name,
			u.name
		ORDER BY st.created_at DESC, st.id DESC
		LIMIT $3 OFFSET $4
	`

	countQuery := `
		SELECT COUNT(*)
		FROM stock_transactions st
		LEFT JOIN warehouses sw
			ON sw.id = st.source_warehouse_id
		LEFT JOIN warehouses dw
			ON dw.id = st.destination_warehouse_id
		INNER JOIN users u
			ON u.id = st.created_by
		WHERE
			($1 = '' OR
				st.transaction_number ILIKE '%' || $1 || '%' OR
				sw.code ILIKE '%' || $1 || '%' OR
				sw.name ILIKE '%' || $1 || '%' OR
				dw.code ILIKE '%' || $1 || '%' OR
				dw.name ILIKE '%' || $1 || '%')
			AND ($2 = '' OR st.type = $2)
	`

	var total int64

	err := r.db.QueryRow(
		ctx,
		countQuery,
		search,
		transactionType,
	).Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung transaksi: %w", err)
	}

	rows, err := r.db.Query(
		ctx,
		query,
		search,
		transactionType,
		limit,
		offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil riwayat transaksi: %w", err)
	}
	defer rows.Close()

	results := make([]TransactionHistory, 0)

	for rows.Next() {
		var item TransactionHistory

		err := rows.Scan(
			&item.ID,
			&item.TransactionNumber,
			&item.Type,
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
			return nil, 0, fmt.Errorf("gagal membaca data transaksi: %w", err)
		}

		results = append(results, item)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("terjadi kesalahan saat membaca transaksi: %w", err)
	}

	return results, total, nil
}
