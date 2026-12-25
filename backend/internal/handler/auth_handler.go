package handler

import (
	"errors"
	"net/http"

	"stockflow/backend/internal/service"

	"github.com/gin-gonic/gin"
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
	Password string `json:"password" binding:"required"`
}

type refreshRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

type forgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type resetPasswordRequest struct {
	Token       string `json:"token" binding:"required"`
	NewPassword string `json:"new_password" binding:"required"`
}

func (h *AuthHandler) Login(c *gin.Context) {
	var request loginRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Email atau password tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   result,
	})
}

func (h *AuthHandler) Refresh(c *gin.Context) {
	var request refreshRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Refresh token wajib diisi",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   result,
	})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	var request refreshRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Refresh token wajib diisi",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Logout berhasil",
	})
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var request forgotPasswordRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Format email tidak valid",
		})
		return
	}

	err := h.passwordResetService.ForgotPassword(
		c.Request.Context(),
		request.Email,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Terjadi kesalahan pada server",
		})
		return
	}

	// Pesan dibuat sama, baik email terdaftar maupun tidak.
	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Jika email terdaftar, instruksi reset password akan dikirim.",
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var request resetPasswordRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Token dan password baru wajib diisi",
		})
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
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  "error",
				"message": "Token reset password tidak valid atau kedaluwarsa",
			})

		case errors.Is(err, service.ErrInvalidNewPassword):
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  "error",
				"message": "Password baru harus terdiri dari 8 sampai 72 byte",
			})

		default:
			c.JSON(http.StatusInternalServerError, gin.H{
				"status":  "error",
				"message": "Terjadi kesalahan pada server",
			})
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Password berhasil direset. Silakan login kembali.",
	})
}

func (h *AuthHandler) handleAuthError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrInvalidCredentials):
		c.JSON(http.StatusUnauthorized, gin.H{
			"status":  "error",
			"message": "Email atau password salah",
		})

	case errors.Is(err, service.ErrInvalidRefreshToken):
		c.JSON(http.StatusUnauthorized, gin.H{
			"status":  "error",
			"message": "Refresh token tidak valid atau sudah kedaluwarsa",
		})

	case errors.Is(err, service.ErrInactiveAccount):
		c.JSON(http.StatusForbidden, gin.H{
			"status":  "error",
			"message": "Akun tidak aktif",
		})

	case errors.Is(err, service.ErrUserNotFound):
		c.JSON(http.StatusNotFound, gin.H{
			"status":  "error",
			"message": "User tidak ditemukan",
		})

	default:
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Terjadi kesalahan pada server",
		})
	}
}

func (h *AuthHandler) Me(c *gin.Context) {
	userIDValue, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"status":  "error",
			"message": "Autentikasi diperlukan",
		})
		return
	}

	userID, ok := userIDValue.(int64)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"status":  "error",
			"message": "Identitas user tidak valid",
		})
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

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   user,
	})
}
