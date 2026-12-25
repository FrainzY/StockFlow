package handler

import (
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type AuthHandler struct {
	authService          *service.AuthService
	passwordResetService *service.PasswordResetService
}

func NewAuthHandler(
	authService *service.AuthService,
	passwordResetService *service.PasswordResetService,
) *AuthHandler {
	return &AuthHandler{
		authService:          authService,
		passwordResetService: passwordResetService,
	}
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,max=72"`
}

type refreshRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required,max=4096"`
}

type forgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type resetPasswordRequest struct {
	Token       string `json:"token" binding:"required,max=64"`
	NewPassword string `json:"new_password" binding:"required"`
}

func (h *AuthHandler) Login(c *gin.Context) {
	var request loginRequest

	if err := bindAuthJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Email atau password tidak valid",
		)
		return
	}

	if len(request.Password) > 72 {
		respondError(
			c,
			http.StatusBadRequest,
			"Password tidak boleh lebih dari 72 byte",
		)
		return
	}

	result, err := h.authService.Login(
		c.Request.Context(),
		request.Email,
		request.Password,
	)
	if err != nil {
		h.handleAuthError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		result,
	)
}

func (h *AuthHandler) Refresh(c *gin.Context) {
	var request refreshRequest

	if err := bindAuthJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Refresh token wajib diisi",
		)
		return
	}

	result, err := h.authService.Refresh(
		c.Request.Context(),
		request.RefreshToken,
	)
	if err != nil {
		h.handleAuthError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		result,
	)
}

func (h *AuthHandler) Logout(c *gin.Context) {
	var request refreshRequest

	if err := bindAuthJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Refresh token wajib diisi",
		)
		return
	}

	err := h.authService.Logout(
		c.Request.Context(),
		request.RefreshToken,
	)
	if err != nil {
		h.handleAuthError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Logout berhasil",
		nil,
	)
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var request forgotPasswordRequest

	if err := bindAuthJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format email tidak valid",
		)
		return
	}

	err := h.passwordResetService.ForgotPassword(
		c.Request.Context(),
		request.Email,
	)
	if err != nil {
		log.Printf("ERROR ForgotPassword: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
		return
	}

	// Pesan tetap sama untuk email terdaftar maupun tidak.
	respondSuccess(
		c,
		http.StatusOK,
		"Jika email terdaftar, instruksi reset password akan dikirim.",
		nil,
	)
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var request resetPasswordRequest

	if err := bindAuthJSON(c, &request); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Token dan password baru wajib diisi",
		)
		return
	}

	err := h.passwordResetService.ResetPassword(
		c.Request.Context(),
		request.Token,
		request.NewPassword,
	)
	if err != nil {
		switch {
		case errors.Is(err, service.ErrInvalidPasswordResetToken):
			respondError(
				c,
				http.StatusBadRequest,
				"Token reset password tidak valid atau kedaluwarsa",
			)

		case errors.Is(err, service.ErrInvalidNewPassword):
			respondError(
				c,
				http.StatusBadRequest,
				"Password baru harus terdiri dari 8 sampai 72 byte",
			)

		default:
			log.Printf("ERROR ResetPassword: %+v", err)

			respondError(
				c,
				http.StatusInternalServerError,
				"Terjadi kesalahan pada server",
			)
		}
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Password berhasil direset. Silakan login kembali.",
		nil,
	)
}

func (h *AuthHandler) handleAuthError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrInvalidCredentials):
		respondError(
			c,
			http.StatusUnauthorized,
			"Email atau password salah",
		)

	case errors.Is(err, service.ErrInvalidRefreshToken):
		respondError(
			c,
			http.StatusUnauthorized,
			"Refresh token tidak valid atau sudah kedaluwarsa",
		)

	case errors.Is(err, service.ErrInactiveAccount):
		respondError(
			c,
			http.StatusForbidden,
			"Akun tidak aktif",
		)

	case errors.Is(err, service.ErrUserNotFound):
		respondError(
			c,
			http.StatusNotFound,
			"User tidak ditemukan",
		)

	default:
		log.Printf("ERROR Auth: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
	}
}

func (h *AuthHandler) Me(c *gin.Context) {
	userIDValue, exists := c.Get("user_id")
	if !exists {
		respondError(
			c,
			http.StatusUnauthorized,
			"Autentikasi diperlukan",
		)
		return
	}

	userID, ok := userIDValue.(int64)
	if !ok || userID <= 0 {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas user tidak valid",
		)
		return
	}

	user, err := h.authService.GetMe(
		c.Request.Context(),
		userID,
	)
	if err != nil {
		h.handleAuthError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"",
		user,
	)
}
