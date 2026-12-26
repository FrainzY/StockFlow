import { CheckCheck, LoaderCircle, Package, RefreshCw, X } from "lucide-react";

import {
    useMarkAllNotificationsAsRead,
    useMarkNotificationAsRead,
    useNotifications,
    useUnreadNotificationCount,
} from "../hooks/useNotifications.ts";

interface NotificationDropdownProps {
    onClose: () => void;
}

const formatNotificationDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "-";
    }

    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    }).format(parsedDate);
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
            id="notification-dropdown"
            className="absolute right-0 top-full z-50 mt-3 flex max-h-[min(32rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            role="dialog"
            aria-label="Notification Center"
        >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-2 border-b border-slate-100 px-3 py-4 sm:px-5">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900">
                        Notifications
                    </h3>

                    <p
                        className="mt-0.5 text-xs text-slate-500"
                        aria-live="polite"
                    >
                        {unreadCount} unread notifications
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        disabled={
                            unreadCount === 0 ||
                            markAllAsReadMutation.isPending
                        }
                        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
                    >
                        {markAllAsReadMutation.isPending ? (
                            <LoaderCircle
                                size={14}
                                className="animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <CheckCheck size={14} aria-hidden="true" />
                        )}

                        <span>Mark all as read</span>
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close notifications"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
            </div>

            {/* Notification List */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {isLoading ? (
                    <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-2 py-12 text-slate-500"
                    >
                        <LoaderCircle
                            size={24}
                            className="animate-spin"
                        />

                        <p className="text-sm">
                            Loading notifications...
                        </p>
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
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
                    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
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
                                markAsReadMutation.isPending &&
                                markAsReadMutation.variables === notification.id
                            }
                            aria-label={`${notification.title}. ${notification.message}. ${
                                notification.is_read ? "Read" : "Unread"
                            }`}
                            className={`flex w-full items-start gap-3 border-b border-slate-100 px-3 py-4 text-left transition hover:bg-slate-50 disabled:cursor-wait sm:px-5 ${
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
                                <Package size={17} aria-hidden="true" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                    <p
                                        className={`break-words text-sm ${
                                            notification.is_read
                                                ? "font-medium text-slate-700"
                                                : "font-semibold text-slate-900"
                                        }`}
                                    >
                                        {notification.title}
                                    </p>

                                    {!notification.is_read && (
                                        <span
                                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>

                                <p className="mt-1 break-words text-xs leading-relaxed text-slate-600">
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
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 px-3 py-3 sm:px-5">
                <span className="text-xs text-slate-400">
                    Showing {notifications.length} notifications
                </span>

                <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    aria-label="Refresh notifications"
                    className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                >
                    <RefreshCw
                        size={15}
                        className={isFetching ? "animate-spin" : ""}
                        aria-hidden="true"
                    />
                </button>
            </div>

            {/* Close */}
            <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
                <X size={18} aria-hidden="true" />
            </button>
        </div>
    );
};

export default NotificationDropdown;
