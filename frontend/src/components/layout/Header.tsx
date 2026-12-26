import { useState } from "react";
import { LogOut, UserRound, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../features/auth/context/auth.context";
import NotificationBell from "../../features/notifications/components/NotificationBell";
import { useLayout } from "../../shared/contexts/LayoutContext";

const Header = () => {
    const navigate = useNavigate();
    const { session, logout } = useAuth();
    const { isSidebarOpen, openSidebar } = useLayout();

    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setIsLoggingOut(true);

        try {
            await logout();
            navigate("/login", { replace: true });
        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:h-20 sm:px-6 lg:px-8">
            {/* Page Title */}
            <div className="flex min-w-0 items-center gap-3">
                {/* Mobile Menu Button */}
                <button
                    type="button"
                    onClick={openSidebar}
                    className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
                    aria-label="Buka menu navigasi"
                    aria-expanded={isSidebarOpen}
                >
                    <Menu size={22} />
                </button>

                <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">
                        Dashboard
                    </h2>

                    <p className="hidden text-sm text-slate-500 sm:block">
                        Welcome back to StockFlow
                    </p>
                </div>
            </div>

            {/* User Actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-5">
                <NotificationBell />

                <div className="hidden h-8 w-px bg-slate-200 sm:block" />

                {/* User Information */}
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-700 sm:h-10 sm:w-10">
                        <UserRound size={20} />
                    </div>

                    <div className="hidden sm:block">
                        <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                            {session?.user.name}
                        </p>

                        <p className="text-xs capitalize text-slate-500">
                            {session?.user.role}
                        </p>
                    </div>
                </div>

                {/* Logout */}
                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-2 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3"
                    aria-label="Logout"
                >
                    <LogOut size={17} />
                    <span className="hidden sm:inline">
                        {isLoggingOut ? "Logging out..." : "Logout"}
                    </span>
                </button>
            </div>
        </header>
    );
};

export default Header;
