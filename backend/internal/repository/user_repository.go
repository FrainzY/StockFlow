package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type User struct {
	ID           int64
	Name         string
	Email        string
	PasswordHash string
	Role         string
	Status       string
	CreatedAt    time.Time
}

type UserRepository struct {
	db *pgxpool.Pool
}

func NewUserRepository(db *pgxpool.Pool) *UserRepository {
	return &UserRepository{db: db}
}

// FindByEmail mencari user berdasarkan email.
func (r *UserRepository) FindByEmail(
	ctx context.Context,
	email string,
) (*User, error) {
	query := `
		SELECT id, name, email, password_hash, role, status
		FROM users
		WHERE email = $1
	`

	var user User

	err := r.db.QueryRow(ctx, query, email).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
		&user.Role,
		&user.Status,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}

	if err != nil {
		return nil, err
	}

	return &user, nil
}

// FindByID mencari user berdasarkan ID.
func (r *UserRepository) FindByID(
	ctx context.Context,
	id int64,
) (*User, error) {
	var user User

	err := r.db.QueryRow(ctx, `
		SELECT id, name, email, password_hash, role, status
		FROM users
		WHERE id = $1
	`, id).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
		&user.Role,
		&user.Status,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}

	if err != nil {
		return nil, err
	}

	return &user, nil
}

// FindAll mengambil daftar user dengan pencarian dan pagination.
func (r *UserRepository) FindAll(
	ctx context.Context,
	search string,
	limit, offset int,
) ([]User, error) {
	query := `
		SELECT id, name, email, role, status, created_at
		FROM users
		WHERE
			$1 = ''
			OR name ILIKE '%' || $1 || '%'
			OR email ILIKE '%' || $1 || '%'
		ORDER BY created_at DESC, id DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.Query(ctx, query, search, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	users := make([]User, 0)

	for rows.Next() {
		var user User

		err := rows.Scan(
			&user.ID,
			&user.Name,
			&user.Email,
			&user.Role,
			&user.Status,
			&user.CreatedAt,
		)
		if err != nil {
			return nil, err
		}

		users = append(users, user)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return users, nil
}

// Count menghitung jumlah user berdasarkan pencarian.
func (r *UserRepository) Count(
	ctx context.Context,
	search string,
) (int64, error) {
	var total int64

	query := `
		SELECT COUNT(*)
		FROM users
		WHERE
			$1 = ''
			OR name ILIKE '%' || $1 || '%'
			OR email ILIKE '%' || $1 || '%'
	`

	err := r.db.QueryRow(ctx, query, search).Scan(&total)
	if err != nil {
		return 0, err
	}

	return total, nil
}

// EmailExists memeriksa apakah email sudah digunakan user lain.
func (r *UserRepository) EmailExists(
	ctx context.Context,
	email string,
	excludeID int64,
) (bool, error) {
	var exists bool

	query := `
		SELECT EXISTS (
			SELECT 1
			FROM users
			WHERE email = $1
			AND id <> $2
		)
	`

	err := r.db.QueryRow(ctx, query, email, excludeID).Scan(&exists)
	if err != nil {
		return false, err
	}

	return exists, nil
}

// Create membuat user baru.
func (r *UserRepository) Create(
	ctx context.Context,
	user *User,
) error {
	query := `
		INSERT INTO users (
			name,
			email,
			password_hash,
			role,
			status
		)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at
	`

	err := r.db.QueryRow(
		ctx,
		query,
		user.Name,
		user.Email,
		user.PasswordHash,
		user.Role,
		user.Status,
	).Scan(
		&user.ID,
		&user.CreatedAt,
	)

	return err
}

func (r *UserRepository) LockAdminChanges(
	ctx context.Context,
	tx pgx.Tx,
) error {
	_, err := tx.Exec(ctx, `
		SELECT pg_advisory_xact_lock(20261220, 1)
	`)

	return err
}

func (r *UserRepository) CountActiveAdmins(
	ctx context.Context,
	tx pgx.Tx,
) (int64, error) {
	var total int64

	err := tx.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM users
		WHERE role = 'admin'
		AND status = 'active'
	`).Scan(&total)

	return total, err
}

func (r *UserRepository) FindByIDForUpdate(
	ctx context.Context,
	tx pgx.Tx,
	id int64,
) (*User, error) {
	var user User

	err := tx.QueryRow(ctx, `
		SELECT id, name, email, password_hash, role, status, created_at
		FROM users
		WHERE id = $1
		FOR UPDATE
	`, id).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
		&user.Role,
		&user.Status,
		&user.CreatedAt,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}

	if err != nil {
		return nil, err
	}

	return &user, nil
}

func (r *UserRepository) UpdateTx(
	ctx context.Context,
	tx pgx.Tx,
	user *User,
) error {
	query := `
		UPDATE users
		SET
			name = $1,
			email = $2,
			role = $3,
			updated_at = NOW()
		WHERE id = $4
		RETURNING status
	`

	return tx.QueryRow(
		ctx,
		query,
		user.Name,
		user.Email,
		user.Role,
		user.ID,
	).Scan(&user.Status)
}

func (r *UserRepository) UpdateStatusTx(
	ctx context.Context,
	tx pgx.Tx,
	id int64,
	status string,
) error {
	commandTag, err := tx.Exec(ctx, `
		UPDATE users
		SET
			status = $1,
			updated_at = NOW()
		WHERE id = $2
	`, status, id)

	if err != nil {
		return err
	}

	if commandTag.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}

func (r *UserRepository) UpdatePasswordTx(
	ctx context.Context,
	tx pgx.Tx,
	userID int64,
	passwordHash string,
) error {
	commandTag, err := tx.Exec(ctx, `
        UPDATE users
        SET
            password_hash = $1,
            updated_at = NOW()
        WHERE id = $2
    `, passwordHash, userID)

	if err != nil {
		return err
	}

	if commandTag.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}
