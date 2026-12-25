package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Category struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	IsActive    bool   `json:"is_active"`
}

type CategoryRepository struct {
	db *pgxpool.Pool
}

var ErrCategoryNotFound = errors.New("kategori tidak ditemukan")

func NewCategoryRepository(db *pgxpool.Pool) *CategoryRepository {
	return &CategoryRepository{db: db}
}

func (r *CategoryRepository) FindAll(
	ctx context.Context,
	limit,
	offset int,
	search string,
) ([]Category, int64, error) {
	searchPattern := "%" + search + "%"

	rows, err := r.db.Query(ctx, `
		SELECT id, name, COALESCE(description, ''), is_active
		FROM categories
		WHERE name ILIKE $1
			OR COALESCE(description, '') ILIKE $1
		ORDER BY id DESC
		LIMIT $2 OFFSET $3
	`, searchPattern, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	categories := make([]Category, 0)

	for rows.Next() {
		var category Category

		err := rows.Scan(
			&category.ID,
			&category.Name,
			&category.Description,
			&category.IsActive,
		)
		if err != nil {
			return nil, 0, err
		}

		categories = append(categories, category)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	var total int64

	err = r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM categories
		WHERE name ILIKE $1
			OR COALESCE(description, '') ILIKE $1
	`, searchPattern).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	return categories, total, nil
}

func (r *CategoryRepository) FindByID(
	ctx context.Context,
	id int64,
) (*Category, error) {
	var category Category

	err := r.db.QueryRow(ctx, `
		SELECT id, name, COALESCE(description, ''), is_active
		FROM categories
		WHERE id = $1
	`, id).Scan(
		&category.ID,
		&category.Name,
		&category.Description,
		&category.IsActive,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &category, nil
}

func (r *CategoryRepository) Create(
	ctx context.Context,
	category *Category,
) error {
	return r.db.QueryRow(ctx, `
		INSERT INTO categories (name, description)
		VALUES ($1, $2)
		RETURNING id, is_active
	`, category.Name, category.Description).Scan(
		&category.ID,
		&category.IsActive,
	)
}

func (r *CategoryRepository) Update(
	ctx context.Context,
	category *Category,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE categories
		SET name = $1,
			description = $2,
			updated_at = NOW()
		WHERE id = $3
	`, category.Name, category.Description, category.ID)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrCategoryNotFound
	}

	return nil
}

func (r *CategoryRepository) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE categories
		SET is_active = $1,
			updated_at = NOW()
		WHERE id = $2
	`, isActive, id)
	if err != nil {
		return err
	}

	if tag.RowsAffected() == 0 {
		return ErrCategoryNotFound
	}

	return nil
}

func (r *CategoryRepository) IsDuplicateName(
	ctx context.Context,
	name string,
	excludeID int64,
) (bool, error) {
	var exists bool

	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM categories
			WHERE LOWER(name) = LOWER($1)
				AND id <> $2
		)
	`, name, excludeID).Scan(&exists)

	return exists, err
}

func IsUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError

	return errors.As(err, &pgErr) &&
		pgErr.Code == "23505" &&
		pgErr.ConstraintName == "idx_categories_name_lower"
}
