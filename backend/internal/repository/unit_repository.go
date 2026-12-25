package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Unit struct {
	ID       int64  `json:"id"`
	Name     string `json:"name"`
	Symbol   string `json:"symbol"`
	IsActive bool   `json:"is_active"`
}

type UnitRepository struct {
	db *pgxpool.Pool
}

var ErrUnitNotFound = errors.New("satuan tidak ditemukan")

func NewUnitRepository(db *pgxpool.Pool) *UnitRepository {
	return &UnitRepository{db: db}
}

func (r *UnitRepository) FindAll(
	ctx context.Context,
	limit, offset int,
) ([]Unit, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM units
	`).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := r.db.Query(ctx, `
		SELECT id, name, symbol, is_active
		FROM units
		ORDER BY id ASC
		LIMIT $1 OFFSET $2
	`, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	units := make([]Unit, 0)

	for rows.Next() {
		var unit Unit

		if err := rows.Scan(
			&unit.ID,
			&unit.Name,
			&unit.Symbol,
			&unit.IsActive,
		); err != nil {
			return nil, 0, err
		}

		units = append(units, unit)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	return units, total, nil
}

func (r *UnitRepository) FindByID(
	ctx context.Context,
	id int64,
) (*Unit, error) {
	var unit Unit

	err := r.db.QueryRow(ctx, `
		SELECT id, name, symbol, is_active
		FROM units
		WHERE id = $1
	`, id).Scan(
		&unit.ID,
		&unit.Name,
		&unit.Symbol,
		&unit.IsActive,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &unit, nil
}

func (r *UnitRepository) Create(
	ctx context.Context,
	unit *Unit,
) error {
	return r.db.QueryRow(ctx, `
		INSERT INTO units (name, symbol)
		VALUES ($1, $2)
		RETURNING id, is_active
	`, unit.Name, unit.Symbol).Scan(
		&unit.ID,
		&unit.IsActive,
	)
}

func (r *UnitRepository) Update(
	ctx context.Context,
	unit *Unit,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE units
		SET name = $1,
			symbol = $2,
			updated_at = NOW()
		WHERE id = $3
	`, unit.Name, unit.Symbol, unit.ID)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrUnitNotFound
	}

	return nil
}

func (r *UnitRepository) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE units
		SET is_active = $1,
			updated_at = NOW()
		WHERE id = $2
	`, isActive, id)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrUnitNotFound
	}

	return nil
}

func (r *UnitRepository) IsDuplicateName(
	ctx context.Context,
	name string,
	excludeID int64,
) (bool, error) {
	var exists bool

	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM units
			WHERE LOWER(name) = LOWER($1)
				AND id <> $2
		)
	`, name, excludeID).Scan(&exists)

	return exists, err
}

func (r *UnitRepository) IsDuplicateSymbol(
	ctx context.Context,
	symbol string,
	excludeID int64,
) (bool, error) {
	var exists bool

	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM units
			WHERE LOWER(symbol) = LOWER($1)
				AND id <> $2
		)
	`, symbol, excludeID).Scan(&exists)

	return exists, err
}

func GetUnitUniqueViolation(err error) string {
	var pgErr *pgconn.PgError

	if !errors.As(err, &pgErr) || pgErr.Code != "23505" {
		return ""
	}

	switch pgErr.ConstraintName {
	case "idx_units_name_lower":
		return "name"
	case "idx_units_symbol_lower":
		return "symbol"
	default:
		return ""
	}
}
