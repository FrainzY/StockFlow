package middleware

import (
	"net/http"
	"strings"

	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/service"

	"github.com/gin-gonic/gin"
)

func AuthMiddleware(
	jwtService *service.JWTService,
	userRepository *repository.UserRepository,
) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")

		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "header Authorization tidak ditemukan",
			})
			return
		}

		parts := strings.Fields(authHeader)

		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "token tidak valid",
			})
			return
		}

		claims, err := jwtService.ValidateToken(parts[1])
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "token tidak valid",
			})
			return
		}

		if claims.UserID <= 0 {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "token tidak valid",
			})
			return
		}

		// Ambil kondisi akun dan role terbaru dari database.
		user, err := userRepository.FindByID(
			c.Request.Context(),
			claims.UserID,
		)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
				"status":  "error",
				"message": "gagal memverifikasi akun pengguna",
			})
			return
		}

		if user == nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "akun pengguna tidak ditemukan",
			})
			return
		}

		if !strings.EqualFold(strings.TrimSpace(user.Status), "active") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "akun tidak aktif",
			})
			return
		}

		role := strings.ToLower(strings.TrimSpace(user.Role))

		switch role {
		case "admin", "manager", "staff":
			// Role valid.
		default:
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"status":  "error",
				"message": "peran pengguna tidak valid",
			})
			return
		}

		// Gunakan data terbaru dari database, bukan role dari JWT.
		c.Set("user_id", user.ID)
		c.Set("user_role", role)

		c.Next()
	}
}
