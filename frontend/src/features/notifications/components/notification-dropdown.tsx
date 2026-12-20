import { CheckCheck, LoaderCircle, Package, RefreshCw } from "lucide-react";

import {
    useMarkAllNotificationsAsRead,
    useMarkNotificationAsRead,
    useNotifications,
    useUnreadNotificationCount,
} from "../hooks/use-notifications";

interface NotificationDropdownProps {
    onClose: () => void;
}

const formatNotificationDate = (date: string) => {
    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(date));
};

const NotificationDropdown = ({
    onClose,
}: NotificationDropdownProps) => {
    const {
        data,
        isLoading,
        isError,
        refetch,
        isFetching,
    } = useNotifications(10, 0);

    const { data: unreadData } = useUnreadNotificationCount();

    const markAsReadMutation = useMarkNotificationAsRead();
    const markAllAsReadMutation = useMarkAllNotificationsAsRead();

    const notifications = data?.data ?? [];
    const unreadCount = unreadData?.data.unread_count ?? 0;

    const handleNotificationClick = (id: number, isRead: boolean) => {
        if (isRead) return;

        markAsReadMutation.mutate(id);
    };

    const handleMarkAllAsRead = () => {
        markAllAsReadMutation.mutate();
    };

    return (
        <div
            className="absolute right-0 top-full z-50 mt-3 w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            role="dialog"
            aria-label="Notification Center"
        >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">
                        Notifications
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500">
                        {unreadCount} unread notifications
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={
                        unreadCount === 0 ||
                        markAllAsReadMutation.isPending
                    }
                    className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
                >
                    {markAllAsReadMutation.isPending ? (
                        <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                        <CheckCheck size={14} />
                    )}

                    Mark all as read
                </button>
            </div>

            {/* Notification List */}
            <div className="max-h-[420px] overflow-y-auto">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-500">
                        <LoaderCircle
                            size={24}
                            className="animate-spin"
                        />

                        <p className="text-sm">
                            Loading notifications...
                        </p>
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
                        <p className="text-sm text-red-600">
                            Failed to load notifications.
                        </p>

                        <button
                            type="button"
                            onClick={() => refetch()}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
                        >
                            <RefreshCw size={15} />
                            Try again
                        </button>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Package size={22} />
                        </div>

                        <p className="text-sm font-medium text-slate-700">
                            No notifications yet
                        </p>

                        <p className="text-xs text-slate-500">
                            You are all caught up.
                        </p>
                    </div>
                ) : (
                    notifications.map((notification) => (
                        <button
                            key={notification.id}
                            type="button"
                            onClick={() =>
                                handleNotificationClick(
                                    notification.id,
                                    notification.is_read,
                                )
                            }
                            disabled={
                                !notification.is_read &&
                                markAsReadMutation.isPending
                            }
                            className={`flex w-full items-start gap-3 border-b border-slate-100 px-5 py-4 text-left transition hover:bg-slate-50 disabled:cursor-wait ${
                                notification.is_read
                                    ? "bg-white"
                                    : "bg-blue-50/50"
                            }`}
                        >
                            <div
                                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                    notification.type === "LOW_STOCK"
                                        ? "bg-amber-100 text-amber-600"
                                        : "bg-blue-100 text-blue-600"
                                }`}
                            >
                                <Package size={17} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                    <p
                                        className={`text-sm ${
                                            notification.is_read
                                                ? "font-medium text-slate-700"
                                                : "font-semibold text-slate-900"
                                        }`}
                                    >
                                        {notification.title}
                                    </p>

                                    {!notification.is_read && (
                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                                    )}
                                </div>

                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    {notification.message}
                                </p>

                                <p className="mt-2 text-[11px] text-slate-400">
                                    {formatNotificationDate(
                                        notification.created_at,
                                    )}
                                </p>
                            </div>
                        </button>
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                <span className="text-xs text-slate-400">
                    Showing {notifications.length} notifications
                </span>

                <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    aria-label="Refresh notifications"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                >
                    <RefreshCw
                        size={15}
                        className={isFetching ? "animate-spin" : ""}
                    />
                </button>
            </div>

            {/* Close */}
            <button
                type="button"
                onClick={onClose}
                className="sr-only"
            >
                Close notifications
            </button>
        </div>
    );
};

export default NotificationDropdown;
