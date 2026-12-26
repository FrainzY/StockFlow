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

type NotificationListSuccessResponse struct {
	Status     string `json:"status" example:"success"`
	Message    string `json:"message" example:"Notifikasi berhasil diambil"`
	Data       any    `json:"data"`
	Pagination struct {
		Total  int64 `json:"total" example:"15"`
		Limit  int   `json:"limit" example:"10"`
		Offset int   `json:"offset" example:"0"`
	} `json:"pagination"`
}

type NotificationUnreadCountSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Jumlah notifikasi belum dibaca berhasil diambil"`
	Data    struct {
		UnreadCount int64 `json:"unread_count" example:"5"`
	} `json:"data"`
}

type NotificationMarkAllReadSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Seluruh notifikasi berhasil ditandai sebagai dibaca"`
	Data    struct {
		UpdatedCount int64 `json:"updated_count" example:"5"`
	} `json:"data"`
}

type NotificationSimpleSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Notifikasi berhasil ditandai sebagai dibaca"`
}

type NotificationErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Notifikasi tidak ditemukan atau sudah dibaca"`
}

// GetAll godoc
// @Summary Get user notifications
// @Description Retrieve notifications belonging to the authenticated user, with pagination.
// @Tags Notifications
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Success 200 {object} NotificationListSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} NotificationErrorResponse
// @Router /notifications [get]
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

// GetUnreadCount godoc
// @Summary Get unread notification count
// @Description Retrieve the number of unread notifications belonging to the authenticated user.
// @Tags Notifications
// @Security BearerAuth
// @Produce json
// @Success 200 {object} NotificationUnreadCountSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} NotificationErrorResponse
// @Router /notifications/unread-count [get]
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

// MarkAsRead godoc
// @Summary Mark a notification as read
// @Description Mark one notification belonging to the authenticated user as read. Returns 404 if the notification does not exist, belongs to another user, or has already been read.
// @Tags Notifications
// @Security BearerAuth
// @Produce json
// @Param id path int true "Notification ID"
// @Success 200 {object} NotificationSimpleSuccessResponse
// @Failure 400 {object} NotificationErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 404 {object} NotificationErrorResponse
// @Failure 500 {object} NotificationErrorResponse
// @Router /notifications/{id}/read [patch]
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

// MarkAllAsRead godoc
// @Summary Mark all notifications as read
// @Description Mark all unread notifications belonging to the authenticated user as read.
// @Tags Notifications
// @Security BearerAuth
// @Produce json
// @Success 200 {object} NotificationMarkAllReadSuccessResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 500 {object} NotificationErrorResponse
// @Router /notifications/read-all [patch]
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

// getNotificationUserID retrieves the user_id stored by AuthMiddleware.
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
