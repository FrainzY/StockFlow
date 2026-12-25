package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/mail"
	"net/url"
	"strings"

	"stockflow/backend/internal/repository"

	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrInvalidPasswordResetToken = errors.New("token reset password tidak valid atau kedaluwarsa")
	ErrInvalidNewPassword        = errors.New("password baru harus terdiri dari 8 sampai 72 byte")
)

type PasswordResetService struct {
	db                     *pgxpool.Pool
	userRepository         *repository.UserRepository
	passwordResetTokenRepo *repository.PasswordResetTokenRepository
	refreshTokenRepo       *repository.RefreshTokenRepository
	passwordResetTokenSvc  *PasswordResetTokenService
	emailService           *EmailService
	frontendURL            string
}

func NewPasswordResetService(
	db *pgxpool.Pool,
	userRepository *repository.UserRepository,
	passwordResetTokenRepo *repository.PasswordResetTokenRepository,
	refreshTokenRepo *repository.RefreshTokenRepository,
	passwordResetTokenSvc *PasswordResetTokenService,
	emailService *EmailService,
	frontendURL string,
) *PasswordResetService {
	return &PasswordResetService{
		db:                     db,
		userRepository:         userRepository,
		passwordResetTokenRepo: passwordResetTokenRepo,
		refreshTokenRepo:       refreshTokenRepo,
		passwordResetTokenSvc:  passwordResetTokenSvc,
		emailService:           emailService,
		frontendURL:            strings.TrimRight(frontendURL, "/"),
	}
}

func (s *PasswordResetService) ForgotPassword(
	ctx context.Context,
	email string,
) error {
	email = strings.ToLower(strings.TrimSpace(email))

	parsedEmail, err := mail.ParseAddress(email)
	if err != nil || parsedEmail.Address != email {
		return nil
	}

	user, err := s.userRepository.FindByEmail(ctx, email)
	if err != nil {
		return err
	}

	// Selalu memberikan hasil generik jika email tidak ditemukan
	// atau akun tidak aktif.
	if user == nil || !strings.EqualFold(user.Status, "active") {
		return nil
	}

	rawToken, tokenHash, expiresAt, err :=
		s.passwordResetTokenSvc.Generate()
	if err != nil {
		return err
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Lock user terlebih dahulu agar urutan locking konsisten.
	lockedUser, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		user.ID,
	)
	if err != nil {
		return err
	}

	if lockedUser == nil || !strings.EqualFold(strings.TrimSpace(lockedUser.Status), "active") {
		return nil
	}

	// Invalidasi semua token reset sebelumnya.
	if err := s.passwordResetTokenRepo.RevokeAllByUserIDTx(
		ctx,
		tx,
		lockedUser.ID,
	); err != nil {
		return err
	}

	// Simpan token hash baru.
	if err := s.passwordResetTokenRepo.Create(
		ctx,
		tx,
		lockedUser.ID,
		tokenHash,
		expiresAt,
	); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	resetURL := fmt.Sprintf(
		"%s/reset-password?token=%s",
		s.frontendURL,
		url.QueryEscape(rawToken),
	)

	if err := s.emailService.SendPasswordResetEmail(
		lockedUser.Email,
		resetURL,
	); err != nil {
		slog.Error(
			"gagal mengirim email reset password",
			"error", err,
		)

		return nil
	}

	return nil
}

func (s *PasswordResetService) ResetPassword(
	ctx context.Context,
	rawToken string,
	newPassword string,
) error {
	rawToken = strings.TrimSpace(rawToken)

	if rawToken == "" {
		return ErrInvalidPasswordResetToken
	}

	if len(newPassword) < 8 || len(newPassword) > 72 {
		return ErrInvalidNewPassword
	}

	tokenHash := s.passwordResetTokenSvc.Hash(rawToken)

	// Cari user ID tanpa mengunci token terlebih dahulu.
	userID, err := s.passwordResetTokenRepo.FindUserIDByTokenHash(
		ctx,
		tokenHash,
	)
	if err != nil {
		return err
	}

	if userID == 0 {
		return ErrInvalidPasswordResetToken
	}

	// Hash password sebelum membuka transaksi agar transaksi
	// tidak terlalu lama menahan database lock.
	passwordHash, err := HashPassword(newPassword)
	if err != nil {
		return err
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	// Lock user terlebih dahulu.
	user, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		userID,
	)
	if err != nil {
		return err
	}

	if user == nil || !strings.EqualFold(user.Status, "active") {
		return ErrInvalidPasswordResetToken
	}

	// Periksa kembali token setelah user terkunci.
	// Ini juga menangani token yang digunakan secara bersamaan.
	token, err := s.passwordResetTokenRepo.FindValidForUpdate(
		ctx,
		tx,
		tokenHash,
	)
	if err != nil {
		return err
	}

	if token == nil || token.UserID != user.ID {
		return ErrInvalidPasswordResetToken
	}

	// Update password.
	if err := s.userRepository.UpdatePasswordTx(
		ctx,
		tx,
		user.ID,
		passwordHash,
	); err != nil {
		return err
	}

	// Tandai token reset sebagai terpakai.
	if err := s.passwordResetTokenRepo.MarkAsUsed(
		ctx,
		tx,
		token.ID,
	); err != nil {
		return err
	}

	// Cabut seluruh refresh token agar sesi lama tidak dapat digunakan.
	if err := s.refreshTokenRepo.RevokeAllByUserIDTx(
		ctx,
		tx,
		user.ID,
	); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	return nil
}
