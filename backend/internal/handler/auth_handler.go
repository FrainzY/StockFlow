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

// Request DTOs

type loginRequest struct {
	Email    string `json:"email" binding:"required,email" example:"admin@stockflow.com"`
	Password string `json:"password" binding:"required,max=72" example:"SecurePassword123"`
}

type refreshRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required,max=4096" example:"your_refresh_token"`
}

type forgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email" example:"admin@stockflow.com"`
}

type resetPasswordRequest struct {
	Token       string `json:"token" binding:"required,max=64" example:"your_password_reset_token"`
	NewPassword string `json:"new_password" binding:"required" example:"NewSecurePassword123"`
}

// Swagger Response DTOs

// AuthErrorResponse represents an authentication API error.
type AuthErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Email atau password salah"`
}

// AuthTokenSuccessResponse represents a successful login or refresh response.
type AuthTokenSuccessResponse struct {
	Status string                `json:"status" example:"success"`
	Data   service.LoginResponse `json:"data"`
}

// AuthUserSuccessResponse represents a successful current-user response.
type AuthUserSuccessResponse struct {
	Status string           `json:"status" example:"success"`
	Data   service.UserInfo `json:"data"`
}

// AuthSimpleSuccessResponse represents a successful operation without data.
type AuthSimpleSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message,omitempty" example:"Logout berhasil"`
}

// Login godoc
// @Summary User login
// @Description Authenticate user using email and password. Returns access token and refresh token.
// @Tags Authentication
// @Accept json
// @Produce json
// @Param request body loginRequest true "Login credentials"
// @Success 200 {object} AuthTokenSuccessResponse
// @Failure 400 {object} AuthErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/login [post]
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

// Refresh godoc
// @Summary Refresh access token
// @Description Generate a new access token and refresh token using a valid refresh token. The old refresh token will be revoked.
// @Tags Authentication
// @Accept json
// @Produce json
// @Param request body refreshRequest true "Refresh token"
// @Success 200 {object} AuthTokenSuccessResponse
// @Failure 400 {object} AuthErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/refresh [post]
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

// Logout godoc
// @Summary User logout
// @Description Revoke the provided refresh token. An already invalid or revoked token is treated as a successful logout.
// @Tags Authentication
// @Accept json
// @Produce json
// @Param request body refreshRequest true "Refresh token"
// @Success 200 {object} AuthSimpleSuccessResponse
// @Failure 400 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/logout [post]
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

// ForgotPassword godoc
// @Summary Request password reset
// @Description Send password reset instructions if the email is registered. The response does not reveal whether the email exists.
// @Tags Authentication
// @Accept json
// @Produce json
// @Param request body forgotPasswordRequest true "Registered email address"
// @Success 200 {object} AuthSimpleSuccessResponse
// @Failure 400 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/forgot-password [post]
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

// ResetPassword godoc
// @Summary Reset user password
// @Description Reset password using a valid password reset token. The new password must contain 8 to 72 bytes.
// @Tags Authentication
// @Accept json
// @Produce json
// @Param request body resetPasswordRequest true "Reset password information"
// @Success 200 {object} AuthSimpleSuccessResponse
// @Failure 400 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/reset-password [post]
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

// Me godoc
// @Summary Get current authenticated user
// @Description Retrieve information about the currently authenticated user.
// @Tags Authentication
// @Produce json
// @Security BearerAuth
// @Success 200 {object} AuthUserSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} AuthErrorResponse
// @Failure 500 {object} AuthErrorResponse
// @Router /auth/me [get]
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
