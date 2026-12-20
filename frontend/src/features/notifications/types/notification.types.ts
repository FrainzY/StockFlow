export type NotificationType =
    | "LOW_STOCK"
    | "STOCK_IN"
    | "STOCK_OUT"
    | "STOCK_ADJUSTMENT"
    | "STOCK_TRANSFER";

export type NotificationEntityType =
    | "PRODUCT"
    | "STOCK_IN"
    | "STOCK_OUT"
    | "STOCK_ADJUSTMENT"
    | "STOCK_TRANSFER";

export interface Notification {
    id: number;
    user_id: number;
    title: string;
    message: string;
    type: NotificationType;
    entity_type: NotificationEntityType | null;
    entity_id: number | null;
    is_read: boolean;
    created_at: string;
    read_at: string | null;
}

export interface NotificationPagination {
    limit: number;
    offset: number;
    total: number;
}

export interface NotificationResponse {
    status: string;
    message: string;
    data: Notification[];
    pagination: NotificationPagination;
}

export interface UnreadCountResponse {
    status: string;
    message: string;
    data: {
        unread_count: number;
    };
}

export interface MarkAsReadResponse {
    status: string;
    message: string;
}

export interface MarkAllAsReadResponse {
    status: string;
    message: string;
    data: {
        updated_count: number;
    };
}
