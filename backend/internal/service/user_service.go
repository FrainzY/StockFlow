package service

import (
	"context"
	"errors"
	"fmt"
	"net/mail"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"stockflow/backend/internal/repository"
)

var (
	ErrInvalidUserInput     = errors.New("data user tidak valid")
	ErrEmailAlreadyExists   = errors.New("email sudah digunakan")
	ErrCannotDeactivateSelf = errors.New("tidak dapat menonaktifkan akun sendiri")
	ErrLastActiveAdmin      = errors.New("tidak dapat menonaktifkan atau menurunkan role admin aktif terakhir")
)

type CreateUserInput struct {
	Name     string
	Email    string
	Password string
	Role     string
	Status   string
}

type UpdateUserInput struct {
	Name  string
	Email string
	Role  string
}

type UserService struct {
	db                     *pgxpool.Pool
	userRepository         *repository.UserRepository
	refreshTokenRepository *repository.RefreshTokenRepository
}

func NewUserService(
	db *pgxpool.Pool,
	userRepository *repository.UserRepository,
	refreshTokenRepository *repository.RefreshTokenRepository,
) *UserService {
	return &UserService{
		db:                     db,
		userRepository:         userRepository,
		refreshTokenRepository: refreshTokenRepository,
	}
}

// GetAll mengambil daftar user beserta total datanya.
func (s *UserService) GetAll(
	ctx context.Context,
	search string,
	limit, offset int,
) ([]repository.User, int64, error) {
	if limit <= 0 {
		limit = 10
	}

	if limit > 100 {
		limit = 100
	}

	if offset < 0 {
		offset = 0
	}

	search = strings.TrimSpace(search)

	users, err := s.userRepository.FindAll(
		ctx,
		search,
		limit,
		offset,
	)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal mengambil daftar user: %w", err)
	}

	total, err := s.userRepository.Count(ctx, search)
	if err != nil {
		return nil, 0, fmt.Errorf("gagal menghitung jumlah user: %w", err)
	}

	return users, total, nil
}

// Create membuat user baru.
func (s *UserService) Create(
	ctx context.Context,
	input CreateUserInput,
) (*repository.User, error) {
	name := strings.TrimSpace(input.Name)
	email := normalizeEmail(input.Email)
	role := strings.ToLower(strings.TrimSpace(input.Role))
	status := strings.ToLower(strings.TrimSpace(input.Status))

	if role == "" {
		role = "staff"
	}

	if status == "" {
		status = "active"
	}

	if err := validateUserFields(name, email, role); err != nil {
		return nil, err
	}

	if !isValidStatus(status) {
		return nil, fmt.Errorf("%w: status harus active atau inactive", ErrInvalidUserInput)
	}

	if len(input.Password) < 8 || len(input.Password) > 72 {
		return nil, fmt.Errorf("%w: password harus terdiri dari 8 sampai 72 byte", ErrInvalidUserInput)
	}

	exists, err := s.userRepository.EmailExists(ctx, email, 0)
	if err != nil {
		return nil, fmt.Errorf("gagal memeriksa email: %w", err)
	}

	if exists {
		return nil, ErrEmailAlreadyExists
	}

	passwordHash, err := HashPassword(input.Password)
	if err != nil {
		return nil, fmt.Errorf("gagal melakukan hashing password: %w", err)
	}

	user := &repository.User{
		Name:         name,
		Email:        email,
		PasswordHash: passwordHash,
		Role:         role,
		Status:       status,
	}

	if err := s.userRepository.Create(ctx, user); err != nil {
		if isDuplicateKeyError(err) {
			return nil, ErrEmailAlreadyExists
		}

		return nil, fmt.Errorf("gagal membuat user: %w", err)
	}

	// Password hash tidak perlu dikirim kembali ke handler.
	user.PasswordHash = ""

	return user, nil
}

// Update memperbarui nama, email, dan role user.
func (s *UserService) Update(
	ctx context.Context,
	userID int64,
	input UpdateUserInput,
) (*repository.User, error) {
	if userID <= 0 {
		return nil, ErrUserNotFound
	}

	name := strings.TrimSpace(input.Name)
	email := normalizeEmail(input.Email)
	role := strings.ToLower(strings.TrimSpace(input.Role))

	if err := validateUserFields(name, email, role); err != nil {
		return nil, err
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memulai transaksi: %w", err)
	}
	defer tx.Rollback(ctx)

	// Mengunci perubahan role dan status admin agar tidak berjalan
	// bersamaan dengan perubahan admin lainnya.
	if err := s.userRepository.LockAdminChanges(ctx, tx); err != nil {
		return nil, fmt.Errorf("gagal mengunci perubahan admin: %w", err)
	}

	currentUser, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		userID,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}

		return nil, fmt.Errorf("gagal mengambil data user: %w", err)
	}

	exists, err := s.userRepository.EmailExists(ctx, email, userID)
	if err != nil {
		return nil, fmt.Errorf("gagal memeriksa email: %w", err)
	}

	if exists {
		return nil, ErrEmailAlreadyExists
	}

	// Admin aktif terakhir tidak boleh diturunkan role-nya.
	isActiveAdmin := strings.EqualFold(
		strings.TrimSpace(currentUser.Role),
		"admin",
	) && strings.EqualFold(
		strings.TrimSpace(currentUser.Status),
		"active",
	)

	isDemotingAdmin := !strings.EqualFold(role, "admin")

	if isActiveAdmin && isDemotingAdmin {
		count, err := s.userRepository.CountActiveAdmins(ctx, tx)
		if err != nil {
			return nil, fmt.Errorf("gagal menghitung admin aktif: %w", err)
		}

		if count <= 1 {
			return nil, ErrLastActiveAdmin
		}
	}

	roleChanged := !strings.EqualFold(
		strings.TrimSpace(currentUser.Role),
		role,
	)

	currentUser.Name = name
	currentUser.Email = email
	currentUser.Role = role

	if err := s.userRepository.UpdateTx(ctx, tx, currentUser); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrUserNotFound
		}

		if isDuplicateKeyError(err) {
			return nil, ErrEmailAlreadyExists
		}

		return nil, fmt.Errorf("gagal memperbarui user: %w", err)
	}

	if roleChanged {
		if err := s.refreshTokenRepository.RevokeAllByUserIDTx(
			ctx,
			tx,
			userID,
		); err != nil {
			return nil, fmt.Errorf(
				"gagal mencabut refresh token user: %w",
				err,
			)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("gagal menyimpan perubahan user: %w", err)
	}

	currentUser.PasswordHash = ""

	return currentUser, nil
}

// UpdateStatus mengaktifkan atau menonaktifkan user.
func (s *UserService) UpdateStatus(
	ctx context.Context,
	userID int64,
	status string,
	currentUserID int64,
) error {
	if userID <= 0 {
		return ErrUserNotFound
	}

	status = strings.ToLower(strings.TrimSpace(status))

	if !isValidStatus(status) {
		return fmt.Errorf("%w: status harus active atau inactive", ErrInvalidUserInput)
	}

	if userID == currentUserID && status == "inactive" {
		return ErrCannotDeactivateSelf
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("gagal memulai transaksi: %w", err)
	}
	defer tx.Rollback(ctx)

	if err := s.userRepository.LockAdminChanges(ctx, tx); err != nil {
		return fmt.Errorf("gagal mengunci perubahan admin: %w", err)
	}

	currentUser, err := s.userRepository.FindByIDForUpdate(
		ctx,
		tx,
		userID,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrUserNotFound
		}

		return fmt.Errorf("gagal mengambil data user: %w", err)
	}

	isActiveAdmin := strings.EqualFold(
		strings.TrimSpace(currentUser.Role),
		"admin",
	) && strings.EqualFold(
		strings.TrimSpace(currentUser.Status),
		"active",
	)

	isDeactivating := status == "inactive"

	if isActiveAdmin && isDeactivating {
		count, err := s.userRepository.CountActiveAdmins(ctx, tx)
		if err != nil {
			return fmt.Errorf("gagal menghitung admin aktif: %w", err)
		}

		if count <= 1 {
			return ErrLastActiveAdmin
		}
	}

	if err := s.userRepository.UpdateStatusTx(
		ctx,
		tx,
		userID,
		status,
	); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrUserNotFound
		}

		return fmt.Errorf("gagal memperbarui status user: %w", err)
	}

	if isDeactivating {
		if err := s.refreshTokenRepository.RevokeAllByUserIDTx(
			ctx,
			tx,
			userID,
		); err != nil {
			return fmt.Errorf(
				"gagal mencabut refresh token user: %w",
				err,
			)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("gagal menyimpan perubahan status: %w", err)
	}

	return nil
}

// validateUserFields memvalidasi nama, email, dan role.
func validateUserFields(name, email, role string) error {
	if name == "" || utf8.RuneCountInString(name) > 100 {
		return fmt.Errorf("%w: nama wajib diisi dan maksimal 100 karakter", ErrInvalidUserInput)
	}

	if email == "" || len(email) > 150 {
		return fmt.Errorf("%w: email wajib diisi dan maksimal 150 karakter", ErrInvalidUserInput)
	}

	parsedEmail, err := mail.ParseAddress(email)
	if err != nil || parsedEmail.Address != email {
		return fmt.Errorf("%w: format email tidak valid", ErrInvalidUserInput)
	}

	if !isValidRole(role) {
		return fmt.Errorf("%w: role harus admin, manager, atau staff", ErrInvalidUserInput)
	}

	return nil
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func isValidRole(role string) bool {
	switch role {
	case "admin", "manager", "staff":
		return true
	default:
		return false
	}
}

func isValidStatus(status string) bool {
	switch status {
	case "active", "inactive":
		return true
	default:
		return false
	}
}

func isDuplicateKeyError(err error) bool {
	var pgErr *pgconn.PgError

	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}
