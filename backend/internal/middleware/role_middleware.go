package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

func RequireRoles(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if len(allowedRoles) == 0 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"status":  "error",
				"message": "Tidak ada role yang dikonfigurasi untuk resource ini",
			})
			return
		}

		userRole, exists := c.Get("user_role")

		if !exists {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"status":  "error",
				"message": "Autentikasi diperlukan",
			})
			return
		}

		role, ok := userRole.(string)
		if !ok || strings.TrimSpace(role) == "" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"status":  "error",
				"message": "Peran pengguna tidak valid",
			})
			return
		}

		role = strings.TrimSpace(role)

		for _, allowedRole := range allowedRoles {
			if strings.EqualFold(role, strings.TrimSpace(allowedRole)) {
				c.Next()
				return
			}
		}

		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
			"status":  "error",
			"message": "Anda tidak memiliki izin untuk mengakses resource ini",
		})
	}
}
