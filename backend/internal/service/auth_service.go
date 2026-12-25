package service

import (
	"context"
	"errors"
	"strings"

	"stockflow/backend/internal/repository"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrInvalidCredentials  = errors.New("email atau password salah")
	ErrInactiveAccount     = errors.New("akun tidak aktif")
	ErrInvalidRefreshToken = errors.New("refresh token tidak valid atau sudah kedaluwarsa")
	ErrUserNotFound        = errors.New("user tidak ditemukan")
)

type AuthService struct {
	db                  *pgxpool.Pool
	userRepository      *repository.UserRepository
	refreshTokenRepo    *repository.RefreshTokenRepository
	jwtService          *JWTService
	refreshTokenService *RefreshTokenService
}

type LoginResponse struct {
	AccessToken  string   `json:"access_token"`
	RefreshToken string   `json:"refresh_token"`
	TokenType    string   `json:"token_type"`
	ExpiresIn    int64    `json:"expires_in"`
	User         UserInfo `json:"user"`
}

type UserInfo struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

func NewAuthService(
	db *pgxpool.Pool,
	userRepository *repository.UserRepository,
	refreshTokenRepo *repository.RefreshTokenRepository,
	jwtService *JWTService,
	refreshTokenService *RefreshTokenService,
) *AuthService {
	return &AuthService{
		db:                  db,
		userRepository:      userRepository,
		refreshTokenRepo:    refreshTokenRepo,
		jwtService:          jwtService,
		refreshTokenService: refreshTokenService,
	}
}

func (s *AuthService) Login(
	ctx context.Context,
	email,
	password string,
) (*LoginResponse, error) {
	email = strings.ToLower(strings.TrimSpace(email))

	user, err := s.userRepository.FindByEmail(ctx, email)
	if err != nil {
		return nil, err
	}

	if user == nil || !CheckPassword(password, user.PasswordHash) {
		return nil, ErrInvalidCredentials
	}

	if !strings.EqualFold(strings.TrimSpace(user.Status), "active") {
		return nil, ErrInactiveAccount
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Lock dan periksa kembali user sebelum membuat token.
	lockedUser, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		user.ID,
	)
	if err != nil {
		return nil, err
	}

	if lockedUser == nil {
		return nil, ErrInvalidCredentials
	}

	if !strings.EqualFold(strings.TrimSpace(lockedUser.Status), "active") {
		return nil, ErrInactiveAccount
	}

	response, err := s.createTokenPair(ctx, tx, lockedUser)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return response, nil
}

func (s *AuthService) Refresh(
	ctx context.Context,
	rawRefreshToken string,
) (*LoginResponse, error) {
	if strings.TrimSpace(rawRefreshToken) == "" {
		return nil, ErrInvalidRefreshToken
	}

	tokenHash := s.refreshTokenService.Hash(rawRefreshToken)

	// Cari user ID tanpa mengunci refresh token.
	userID, err := s.refreshTokenRepo.FindUserIDByTokenHash(
		ctx,
		tokenHash,
	)
	if err != nil {
		return nil, err
	}

	if userID == 0 {
		return nil, ErrInvalidRefreshToken
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// Lock user terlebih dahulu agar konsisten dengan ResetPassword.
	user, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		userID,
	)
	if err != nil {
		return nil, err
	}

	if user == nil {
		return nil, ErrInvalidRefreshToken
	}

	// Setelah user terkunci, baru lock dan validasi refresh token.
	oldToken, err := s.refreshTokenRepo.FindValidForUpdate(
		ctx,
		tx,
		tokenHash,
	)
	if err != nil {
		return nil, err
	}

	if oldToken == nil || oldToken.UserID != user.ID {
		return nil, ErrInvalidRefreshToken
	}

	if !strings.EqualFold(strings.TrimSpace(user.Status), "active") {
		if err := s.refreshTokenRepo.Revoke(
			ctx,
			tx,
			oldToken.ID,
		); err != nil {
			return nil, err
		}

		if err := tx.Commit(ctx); err != nil {
			return nil, err
		}

		return nil, ErrInactiveAccount
	}

	// Buat pasangan token baru.
	response, err := s.createTokenPair(ctx, tx, user)
	if err != nil {
		return nil, err
	}

	// Cabut refresh token lama.
	if err := s.refreshTokenRepo.Revoke(
		ctx,
		tx,
		oldToken.ID,
	); err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return response, nil
}

func (s *AuthService) Logout(
	ctx context.Context,
	rawRefreshToken string,
) error {
	if strings.TrimSpace(rawRefreshToken) == "" {
		return ErrInvalidRefreshToken
	}

	tokenHash := s.refreshTokenService.Hash(rawRefreshToken)

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	token, err := s.refreshTokenRepo.FindValidForUpdate(
		ctx,
		tx,
		tokenHash,
	)
	if err != nil {
		return err
	}

	if token == nil {
		return tx.Commit(ctx)
	}

	if err := s.refreshTokenRepo.Revoke(ctx, tx, token.ID); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (s *AuthService) createTokenPair(
	ctx context.Context,
	tx pgx.Tx,
	user *repository.User,
) (*LoginResponse, error) {
	rawRefreshToken, tokenHash, expiresAt, err :=
		s.refreshTokenService.Generate()
	if err != nil {
		return nil, err
	}

	accessToken, err := s.jwtService.GenerateToken(user.ID, user.Role)
	if err != nil {
		return nil, err
	}

	if err := s.refreshTokenRepo.Create(
		ctx,
		tx,
		user.ID,
		tokenHash,
		expiresAt,
	); err != nil {
		return nil, err
	}

	return &LoginResponse{
		AccessToken:  accessToken,
		RefreshToken: rawRefreshToken,
		TokenType:    "Bearer",
		ExpiresIn:    int64(s.jwtService.expiresIn.Seconds()),
		User: UserInfo{
			ID:    user.ID,
			Name:  user.Name,
			Email: user.Email,
			Role:  user.Role,
		},
	}, nil
}

func (s *AuthService) GetMe(
	ctx context.Context,
	userID int64,
) (*UserInfo, error) {
	user, err := s.userRepository.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}

	if user == nil {
		return nil, ErrUserNotFound
	}

	if !strings.EqualFold(user.Status, "active") {
		return nil, ErrInactiveAccount
	}

	return &UserInfo{
		ID:    user.ID,
		Name:  user.Name,
		Email: user.Email,
		Role:  user.Role,
	}, nil
}
