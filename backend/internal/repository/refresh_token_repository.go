package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type RefreshToken struct {
	ID        int64
	UserID    int64
	TokenHash string
	ExpiresAt time.Time
	RevokedAt *time.Time
	CreatedAt time.Time
}

type RefreshTokenRepository struct {
	db *pgxpool.Pool
}

func NewRefreshTokenRepository(db *pgxpool.Pool) *RefreshTokenRepository {
	return &RefreshTokenRepository{db: db}
}

func (r *RefreshTokenRepository) Create(
	ctx context.Context,
	tx pgx.Tx,
	userID int64,
	tokenHash string,
	expiresAt time.Time,
) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO refresh_tokens (
			user_id,
			token_hash,
			expires_at
		)
		VALUES ($1, $2, $3)
	`, userID, tokenHash, expiresAt)

	return err
}

func (r *RefreshTokenRepository) FindValid(
	ctx context.Context,
	tokenHash string,
) (*RefreshToken, error) {
	var token RefreshToken

	err := r.db.QueryRow(ctx, `
		SELECT id, user_id, token_hash, expires_at, revoked_at, created_at
		FROM refresh_tokens
		WHERE token_hash = $1
			AND revoked_at IS NULL
			AND expires_at > NOW()
	`, tokenHash).Scan(
		&token.ID,
		&token.UserID,
		&token.TokenHash,
		&token.ExpiresAt,
		&token.RevokedAt,
		&token.CreatedAt,
	)

	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}

		return nil, err
	}

	return &token, nil
}

func (r *RefreshTokenRepository) Revoke(
	ctx context.Context,
	tx pgx.Tx,
	tokenID int64,
) error {
	_, err := tx.Exec(ctx, `
		UPDATE refresh_tokens
		SET revoked_at = NOW()
		WHERE id = $1
			AND revoked_at IS NULL
	`, tokenID)

	return err
}

func (r *RefreshTokenRepository) FindValidForUpdate(
	ctx context.Context,
	tx pgx.Tx,
	tokenHash string,
) (*RefreshToken, error) {
	var token RefreshToken

	err := tx.QueryRow(ctx, `
		SELECT id, user_id, token_hash, expires_at, revoked_at, created_at
		FROM refresh_tokens
		WHERE token_hash = $1
			AND revoked_at IS NULL
			AND expires_at > NOW()
		FOR UPDATE
	`, tokenHash).Scan(
		&token.ID,
		&token.UserID,
		&token.TokenHash,
		&token.ExpiresAt,
		&token.RevokedAt,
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

func (r *RefreshTokenRepository) RevokeAllByUserIDTx(
	ctx context.Context,
	tx pgx.Tx,
	userID int64,
) error {
	_, err := tx.Exec(ctx, `
        UPDATE refresh_tokens
        SET revoked_at = NOW()
        WHERE user_id = $1
            AND revoked_at IS NULL
    `, userID)

	return err
}

func (r *RefreshTokenRepository) FindUserIDByTokenHash(
	ctx context.Context,
	tokenHash string,
) (int64, error) {
	var userID int64

	err := r.db.QueryRow(ctx, `
        SELECT user_id
        FROM refresh_tokens
        WHERE token_hash = $1
            AND revoked_at IS NULL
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
