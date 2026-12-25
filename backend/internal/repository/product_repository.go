package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/shopspring/decimal"
)

type Product struct {
	ID          int64           `json:"id"`
	SKU         string          `json:"sku"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	CategoryID  int64           `json:"category_id"`
	UnitID      int64           `json:"unit_id"`
	MinStock    decimal.Decimal `json:"min_stock"`
	Status      string          `json:"status"`
}

type ProductRepository struct {
	db *pgxpool.Pool
}

var ErrProductNotFound = errors.New("produk tidak ditemukan")

func NewProductRepository(db *pgxpool.Pool) *ProductRepository {
	return &ProductRepository{db: db}
}

func (r *ProductRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]Product, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM products
		WHERE ($1 = '' OR sku ILIKE '%' || $1 || '%' OR name ILIKE '%' || $1 || '%')
	`, search).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			id,
			sku,
			name,
			COALESCE(description, ''),
			category_id,
			unit_id,
			min_stock,
			status
		FROM products
		WHERE ($1 = '' OR sku ILIKE '%' || $1 || '%' OR name ILIKE '%' || $1 || '%')
		ORDER BY id DESC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	products := make([]Product, 0)

	for rows.Next() {
		var product Product

		err := rows.Scan(
			&product.ID,
			&product.SKU,
			&product.Name,
			&product.Description,
			&product.CategoryID,
			&product.UnitID,
			&product.MinStock,
			&product.Status,
		)
		if err != nil {
			return nil, 0, err
		}

		products = append(products, product)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	return products, total, nil
}

func (r *ProductRepository) FindByID(
	ctx context.Context,
	id int64,
) (*Product, error) {
	var product Product

	err := r.db.QueryRow(ctx, `
		SELECT
			id,
			sku,
			name,
			COALESCE(description, ''),
			category_id,
			unit_id,
			min_stock,
			status
		FROM products
		WHERE id = $1
	`, id).Scan(
		&product.ID,
		&product.SKU,
		&product.Name,
		&product.Description,
		&product.CategoryID,
		&product.UnitID,
		&product.MinStock,
		&product.Status,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &product, nil
}

func (r *ProductRepository) Create(
	ctx context.Context,
	product *Product,
) error {
	return r.db.QueryRow(ctx, `
		INSERT INTO products (
			sku,
			name,
			description,
			category_id,
			unit_id,
			min_stock
		)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, status
	`,
		product.SKU,
		product.Name,
		product.Description,
		product.CategoryID,
		product.UnitID,
		product.MinStock,
	).Scan(&product.ID, &product.Status)
}

func (r *ProductRepository) Update(
	ctx context.Context,
	product *Product,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE products
		SET
			sku = $1,
			name = $2,
			description = $3,
			category_id = $4,
			unit_id = $5,
			min_stock = $6,
			updated_at = NOW()
		WHERE id = $7
	`,
		product.SKU,
		product.Name,
		product.Description,
		product.CategoryID,
		product.UnitID,
		product.MinStock,
		product.ID,
	)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrProductNotFound
	}

	return nil
}

func (r *ProductRepository) UpdateStatus(
	ctx context.Context,
	id int64,
	status string,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE products
		SET status = $1, updated_at = NOW()
		WHERE id = $2
	`, status, id)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrProductNotFound
	}

	return nil
}

func (r *ProductRepository) IsDuplicateSKU(
	ctx context.Context,
	sku string,
	excludeID int64,
) (bool, error) {
	var exists bool

	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM products
			WHERE LOWER(sku) = LOWER($1)
				AND id <> $2
		)
	`, sku, excludeID).Scan(&exists)

	return exists, err
}

func GetProductUniqueViolation(err error) string {
	var pgErr *pgconn.PgError

	if !errors.As(err, &pgErr) || pgErr.Code != "23505" {
		return ""
	}

	if pgErr.ConstraintName == "idx_products_sku_lower" {
		return "sku"
	}

	return ""
}
