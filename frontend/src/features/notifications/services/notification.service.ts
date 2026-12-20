import api from "../../../lib/api";

import type {
    MarkAllAsReadResponse,
    MarkAsReadResponse,
    NotificationResponse,
    UnreadCountResponse,
} from "../types/notification.types";

export const getNotifications = async (
    limit = 10,
    offset = 0,
): Promise<NotificationResponse> => {
    const response = await api.get<NotificationResponse>(
        "/notifications",
        {
            params: {
                limit,
                offset,
            },
        },
    );

    return response.data;
};

export const getUnreadCount = async (): Promise<UnreadCountResponse> => {
    const response = await api.get<UnreadCountResponse>(
        "/notifications/unread-count",
    );

    return response.data;
};

export const markNotificationAsRead = async (
    id: number,
): Promise<MarkAsReadResponse> => {
    const response = await api.patch<MarkAsReadResponse>(
        `/notifications/${id}/read`,
    );

    return response.data;
};

export const markAllNotificationsAsRead =
    async (): Promise<MarkAllAsReadResponse> => {
        const response = await api.patch<MarkAllAsReadResponse>(
            "/notifications/read-all",
        );

        return response.data;
    };
