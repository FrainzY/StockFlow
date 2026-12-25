package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Notification struct {
	ID         int64      `json:"id"`
	UserID     int64      `json:"user_id"`
	Title      string     `json:"title"`
	Message    string     `json:"message"`
	Type       string     `json:"type"`
	EntityType *string    `json:"entity_type"`
	EntityID   *int64     `json:"entity_id"`
	IsRead     bool       `json:"is_read"`
	CreatedAt  time.Time  `json:"created_at"`
	ReadAt     *time.Time `json:"read_at"`
}

type NotificationRepository struct {
	db *pgxpool.Pool
}

func NewNotificationRepository(
	db *pgxpool.Pool,
) *NotificationRepository {
	return &NotificationRepository{
		db: db,
	}
}

func (r *NotificationRepository) FindAll(
	ctx context.Context,
	userID int64,
	limit, offset int,
) ([]Notification, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM notifications
		WHERE user_id = $1
	`, userID).Scan(&total)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal menghitung notifikasi: %w",
			err,
		)
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			id,
			user_id,
			title,
			message,
			type,
			entity_type,
			entity_id,
			is_read,
			created_at,
			read_at
		FROM notifications
		WHERE user_id = $1
		ORDER BY created_at DESC, id DESC
		LIMIT $2 OFFSET $3
	`, userID, limit, offset)

	if err != nil {
		return nil, 0, fmt.Errorf(
			"gagal mengambil notifikasi: %w",
			err,
		)
	}
	defer rows.Close()

	notifications := make([]Notification, 0)

	for rows.Next() {
		var notification Notification

		err := rows.Scan(
			&notification.ID,
			&notification.UserID,
			&notification.Title,
			&notification.Message,
			&notification.Type,
			&notification.EntityType,
			&notification.EntityID,
			&notification.IsRead,
			&notification.CreatedAt,
			&notification.ReadAt,
		)

		if err != nil {
			return nil, 0, fmt.Errorf(
				"gagal mengambil notifikasi: %w",
				err,
			)
		}

		notifications = append(notifications, notification)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	return notifications, total, nil
}

func (r *NotificationRepository) CountUnread(
	ctx context.Context,
	userID int64,
) (int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM notifications
		WHERE user_id = $1
			AND is_read = FALSE
	`, userID).Scan(&total)

	if err != nil {
		return 0, err
	}

	return total, nil
}

func (r *NotificationRepository) MarkAsRead(
	ctx context.Context,
	userID, notificationID int64,
) (bool, error) {
	tag, err := r.db.Exec(ctx, `
		UPDATE notifications
		SET
			is_read = TRUE,
			read_at = NOW()
		WHERE id = $1
			AND user_id = $2
			AND is_read = FALSE
	`, notificationID, userID)

	if err != nil {
		return false, err
	}

	return tag.RowsAffected() > 0, nil
}

func (r *NotificationRepository) MarkAllAsRead(
	ctx context.Context,
	userID int64,
) (int64, error) {
	tag, err := r.db.Exec(ctx, `
		UPDATE notifications
		SET
			is_read = TRUE,
			read_at = NOW()
		WHERE user_id = $1
			AND is_read = FALSE
	`, userID)

	if err != nil {
		return 0, err
	}

	return tag.RowsAffected(), nil
}

func (r *NotificationRepository) CreateForAdminsAndManagers(
	ctx context.Context,
	tx pgx.Tx,
	actorID int64,
	title string,
	message string,
	notificationType string,
	entityType string,
	entityID int64,
) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO notifications (
			user_id,
			title,
			message,
			type,
			entity_type,
			entity_id
		)
		SELECT
			id,
			$2,
			$3,
			$4,
			$5,
			$6
		FROM users
		WHERE LOWER(BTRIM(status)) = 'active'
			AND LOWER(BTRIM(role)) IN ('admin', 'manager')
			AND id <> $1
	`,
		actorID,
		title,
		message,
		notificationType,
		entityType,
		entityID,
	)

	if err != nil {
		return fmt.Errorf("gagal membuat notifikasi: %w", err)
	}

	return nil
}
