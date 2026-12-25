package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PasswordResetToken struct {
	ID        int64
	UserID    int64
	TokenHash string
	ExpiresAt time.Time
	UsedAt    *time.Time
	CreatedAt time.Time
}

type PasswordResetTokenRepository struct {
	db *pgxpool.Pool
}

func NewPasswordResetTokenRepository(
	db *pgxpool.Pool,
) *PasswordResetTokenRepository {
	return &PasswordResetTokenRepository{db: db}
}

func (r *PasswordResetTokenRepository) RevokeAllByUserIDTx(
	ctx context.Context,
	tx pgx.Tx,
	userID int64,
) error {
	_, err := tx.Exec(ctx, `
		UPDATE password_reset_tokens
		SET used_at = NOW()
		WHERE user_id = $1
			AND used_at IS NULL
	`, userID)

	return err
}

func (r *PasswordResetTokenRepository) Create(
	ctx context.Context,
	tx pgx.Tx,
	userID int64,
	tokenHash string,
	expiresAt time.Time,
) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO password_reset_tokens (
			user_id,
			token_hash,
			expires_at
		)
		VALUES ($1, $2, $3)
	`, userID, tokenHash, expiresAt)

	return err
}

func (r *PasswordResetTokenRepository) FindValidForUpdate(
	ctx context.Context,
	tx pgx.Tx,
	tokenHash string,
) (*PasswordResetToken, error) {
	var token PasswordResetToken

	err := tx.QueryRow(ctx, `
		SELECT id, user_id, token_hash, expires_at, used_at, created_at
		FROM password_reset_tokens
		WHERE token_hash = $1
			AND used_at IS NULL
			AND expires_at > NOW()
		FOR UPDATE
	`, tokenHash).Scan(
		&token.ID,
		&token.UserID,
		&token.TokenHash,
		&token.ExpiresAt,
		&token.UsedAt,
		&token.CreatedAt,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}

	if err != nil {
		return nil, err
	}

	return &token, nil
}

func (r *PasswordResetTokenRepository) MarkAsUsed(
	ctx context.Context,
	tx pgx.Tx,
	tokenID int64,
) error {
	commandTag, err := tx.Exec(ctx, `
		UPDATE password_reset_tokens
		SET used_at = NOW()
		WHERE id = $1
			AND used_at IS NULL
	`, tokenID)

	if err != nil {
		return err
	}

	if commandTag.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}

	return nil
}

func (r *PasswordResetTokenRepository) FindUserIDByTokenHash(
	ctx context.Context,
	tokenHash string,
) (int64, error) {
	var userID int64

	err := r.db.QueryRow(ctx, `
		SELECT user_id
		FROM password_reset_tokens
		WHERE token_hash = $1
			AND used_at IS NULL
			AND expires_at > NOW()
	`, tokenHash).Scan(&userID)

	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}

	if err != nil {
		return 0, err
	}

	return userID, nil
}
