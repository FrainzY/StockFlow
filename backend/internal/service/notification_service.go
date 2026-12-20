package service

import (
	"context"

	"stockflow/backend/internal/repository"
)

type NotificationService struct {
	notificationRepository *repository.NotificationRepository
}

func NewNotificationService(
	notificationRepository *repository.NotificationRepository,
) *NotificationService {
	return &NotificationService{
		notificationRepository: notificationRepository,
	}
}

func (s *NotificationService) GetAll(
	ctx context.Context,
	userID int64,
	limit, offset int,
) ([]repository.Notification, int64, error) {
	return s.notificationRepository.FindAll(
		ctx,
		userID,
		limit,
		offset,
	)
}

func (s *NotificationService) GetUnreadCount(
	ctx context.Context,
	userID int64,
) (int64, error) {
	return s.notificationRepository.CountUnread(
		ctx,
		userID,
	)
}

func (s *NotificationService) MarkAsRead(
	ctx context.Context,
	userID, notificationID int64,
) (bool, error) {
	return s.notificationRepository.MarkAsRead(
		ctx,
		userID,
		notificationID,
	)
}

func (s *NotificationService) MarkAllAsRead(
	ctx context.Context,
	userID int64,
) (int64, error) {
	return s.notificationRepository.MarkAllAsRead(
		ctx,
		userID,
	)
}
