package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Warehouse struct {
	ID       int64  `json:"id"`
	Code     string `json:"code"`
	Name     string `json:"name"`
	Location string `json:"location"`
	Status   string `json:"status"`
}

type WarehouseRepository struct {
	db *pgxpool.Pool
}

var ErrWarehouseNotFound = errors.New("gudang tidak ditemukan")

func NewWarehouseRepository(db *pgxpool.Pool) *WarehouseRepository {
	return &WarehouseRepository{
		db: db,
	}
}

func (r *WarehouseRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]Warehouse, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM warehouses
		WHERE (
			$1 = ''
			OR code ILIKE '%' || $1 || '%'
			OR name ILIKE '%' || $1 || '%'
		)
	`, search).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := r.db.Query(ctx, `
		SELECT id, code, name, COALESCE(location, ''), status
		FROM warehouses
		WHERE (
			$1 = ''
			OR code ILIKE '%' || $1 || '%'
			OR name ILIKE '%' || $1 || '%'
		)
		ORDER BY id DESC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	warehouses := make([]Warehouse, 0)

	for rows.Next() {
		var warehouse Warehouse

		err := rows.Scan(
			&warehouse.ID,
			&warehouse.Code,
			&warehouse.Name,
			&warehouse.Location,
			&warehouse.Status,
		)
		if err != nil {
			return nil, 0, err
		}

		warehouses = append(warehouses, warehouse)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	return warehouses, total, nil
}

func (r *WarehouseRepository) FindByID(
	ctx context.Context,
	id int64,
) (*Warehouse, error) {
	var warehouse Warehouse

	err := r.db.QueryRow(ctx, `
		SELECT id, code, name, COALESCE(location, ''), status
		FROM warehouses
		WHERE id = $1
	`, id).Scan(
		&warehouse.ID,
		&warehouse.Code,
		&warehouse.Name,
		&warehouse.Location,
		&warehouse.Status,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &warehouse, nil
}

func (r *WarehouseRepository) Create(
	ctx context.Context,
	warehouse *Warehouse,
) error {
	return r.db.QueryRow(ctx, `
		INSERT INTO warehouses (
			code,
			name,
			location
		)
		VALUES ($1, $2, NULLIF($3, ''))
		RETURNING id, status
	`,
		warehouse.Code,
		warehouse.Name,
		warehouse.Location,
	).Scan(
		&warehouse.ID,
		&warehouse.Status,
	)
}

func (r *WarehouseRepository) Update(
	ctx context.Context,
	warehouse *Warehouse,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE warehouses
		SET
			code = $1,
			name = $2,
			location = NULLIF($3, ''),
			updated_at = NOW()
		WHERE id = $4
	`,
		warehouse.Code,
		warehouse.Name,
		warehouse.Location,
		warehouse.ID,
	)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrWarehouseNotFound
	}

	return nil
}

func (r *WarehouseRepository) UpdateStatus(
	ctx context.Context,
	id int64,
	status string,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE warehouses
		SET
			status = $1,
			updated_at = NOW()
		WHERE id = $2
	`, status, id)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrWarehouseNotFound
	}

	return nil
}

func (r *WarehouseRepository) IsDuplicateCode(
	ctx context.Context,
	code string,
	excludeID int64,
) (bool, error) {
	var exists bool

	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM warehouses
			WHERE LOWER(code) = LOWER($1)
				AND id <> $2
		)
	`, code, excludeID).Scan(&exists)

	return exists, err
}

func GetWarehouseUniqueViolation(err error) string {
	var pgErr *pgconn.PgError

	if !errors.As(err, &pgErr) || pgErr.Code != "23505" {
		return ""
	}

	if pgErr.ConstraintName == "idx_warehouses_code_lower" {
		return "code"
	}

	return ""
}
