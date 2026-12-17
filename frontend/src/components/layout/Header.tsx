
import { Bell, LogOut, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../features/auth/context/auth.context";

const Header = () => {
    const navigate = useNavigate();
    const { session, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
            {/* Page Title */}
            <div>
                <h2 className="text-xl font-semibold text-slate-900">
                    Dashboard
                </h2>
                <p className="text-sm text-slate-500">
                    Welcome back to StockFlow
                </p>
            </div>

            {/* User Actions */}
            <div className="flex items-center gap-5">
                <button
                type="button"
                className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                aria-label="Notifications"
                >
                    <Bell size={20} />

                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
                </button>

                <div className="h-8 w-px bg-slate-200" />

                {/* User Information */}
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                        <UserRound size={20} />
                    </div>

                    <div className="hidden sm:block">
                        <p className="text-sm font-semibold text-slate-800">
                            {session?.user.name}
                        </p>
                        <p className="text-xs capitalize text-slate-500">
                            {session?.user.role}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                    <LogOut size={17} />
                    <span className="hidden sm:inline">Logout</span>
                </button>
            </div>
        </header>
    );
};

export default Header;
