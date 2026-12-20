BEGIN;

CREATE TABLE notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL,
    entity_type VARCHAR(50),
    entity_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_notifications_type CHECK (
        type IN (
            'LOW_STOCK',
            'STOCK_IN',
            'STOCK_OUT',
            'STOCK_ADJUSTMENT',
            'STOCK_TRANSFER'
        )
    ),
    CONSTRAINT chk_notifications_read_at CHECK (
        (
            is_read = FALSE
            AND read_at IS NULL
        )
        OR (
            is_read = TRUE
            AND read_at IS NOT NULL
        )
    )
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);

CREATE INDEX idx_notifications_user_unread ON notifications (user_id, created_at DESC)
WHERE
    is_read = FALSE;

COMMIT;