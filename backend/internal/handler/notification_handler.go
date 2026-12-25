package handler

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/service"
)

type NotificationHandler struct {
	notificationService *service.NotificationService
}

func NewNotificationHandler(
	notificationService *service.NotificationService,
) *NotificationHandler {
	return &NotificationHandler{
		notificationService: notificationService,
	}
}

// GetAll mengambil daftar notifikasi milik user yang sedang login.
func (h *NotificationHandler) GetAll(c *gin.Context) {
	userID, ok := getNotificationUserID(c)
	if !ok {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas pengguna tidak valid",
		)
		return
	}

	limit, offset, _ := parsePagination(c)

	notifications, total, err := h.notificationService.GetAll(
		c.Request.Context(),
		userID,
		limit,
		offset,
	)
	if err != nil {
		log.Printf("ERROR GetAll Notifications: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil notifikasi",
		)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Notifikasi berhasil diambil",
		"data":    notifications,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// GetUnreadCount mengambil jumlah notifikasi yang belum dibaca.
func (h *NotificationHandler) GetUnreadCount(c *gin.Context) {
	userID, ok := getNotificationUserID(c)
	if !ok {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas pengguna tidak valid",
		)
		return
	}

	count, err := h.notificationService.GetUnreadCount(
		c.Request.Context(),
		userID,
	)
	if err != nil {
		log.Printf("ERROR GetUnreadCount Notifications: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat mengambil jumlah notifikasi",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Jumlah notifikasi belum dibaca berhasil diambil",
		gin.H{
			"unread_count": count,
		},
	)
}

// MarkAsRead menandai satu notifikasi sebagai sudah dibaca.
func (h *NotificationHandler) MarkAsRead(c *gin.Context) {
	userID, ok := getNotificationUserID(c)
	if !ok {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas pengguna tidak valid",
		)
		return
	}

	notificationID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || notificationID <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"Notification ID tidak valid",
		)
		return
	}

	updated, err := h.notificationService.MarkAsRead(
		c.Request.Context(),
		userID,
		notificationID,
	)
	if err != nil {
		log.Printf("ERROR MarkAsRead Notification: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat memperbarui notifikasi",
		)
		return
	}

	if !updated {
		respondError(
			c,
			http.StatusNotFound,
			"Notifikasi tidak ditemukan atau sudah dibaca",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Notifikasi berhasil ditandai sebagai dibaca",
		nil,
	)
}

// MarkAllAsRead menandai seluruh notifikasi user sebagai sudah dibaca.
func (h *NotificationHandler) MarkAllAsRead(c *gin.Context) {
	userID, ok := getNotificationUserID(c)
	if !ok {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas pengguna tidak valid",
		)
		return
	}

	updatedCount, err := h.notificationService.MarkAllAsRead(
		c.Request.Context(),
		userID,
	)
	if err != nil {
		log.Printf("ERROR MarkAllAsRead Notifications: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan saat memperbarui seluruh notifikasi",
		)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Seluruh notifikasi berhasil ditandai sebagai dibaca",
		gin.H{
			"updated_count": updatedCount,
		},
	)
}

// Mengambil user_id yang sebelumnya disimpan oleh AuthMiddleware.
func getNotificationUserID(c *gin.Context) (int64, bool) {
	value, exists := c.Get("user_id")
	if !exists {
		return 0, false
	}

	userID, ok := value.(int64)
	if !ok || userID <= 0 {
		return 0, false
	}

	return userID, true
}
