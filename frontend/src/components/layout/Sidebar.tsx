import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Package,
    Tags,
    Ruler,
    Warehouse,
    Boxes,
    ArrowLeftRight,
    ArrowDownToLine,
    ArrowUpFromLine,
    ClipboardList,
    History,
    Users,
    X,
} from "lucide-react";

import { useAuth } from "../../features/auth/context/auth.context";
import { getPermissions } from "../../lib/permissions";
import { useLayout } from "../../shared/contexts/LayoutContext";

const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "Products", path: "/products", icon: Package },
    { label: "Categories", path: "/categories", icon: Tags },
    { label: "Units", path: "/units", icon: Ruler },
    { label: "Warehouses", path: "/warehouses", icon: Warehouse },
    { label: "Inventory", path: "/inventory", icon: Boxes },
    { label: "Stock In", path: "/stock-in", icon: ArrowDownToLine },
    { label: "Stock Out", path: "/stock-out", icon: ArrowUpFromLine },
    { label: "Stock Adjustment", path: "/stock-adjustments", icon: ClipboardList },
    { label: "Stock Transfer", path: "/stock-transfers", icon: ArrowLeftRight },
    { label: "Stock Transactions", path: "/transactions", icon: History },
];

const Sidebar = () => {
    const { session } = useAuth();
    const { isSidebarOpen, closeSidebar } = useLayout();

    const permissions = session
        ? getPermissions(session.user.role)
        : null;

    // Menutup mobile drawer menggunakan tombol Escape.
    useEffect(() => {
        if (!isSidebarOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                closeSidebar();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isSidebarOpen, closeSidebar]);

    const sidebarContent = (
        <>
            {/* Logo */}
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-200 px-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <Boxes size={22} />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            StockFlow
                        </h1>
                        <p className="text-xs text-slate-500">
                            Inventory Management
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={closeSidebar}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                    aria-label="Tutup menu navigasi"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Navigation */}
            <nav
                className="flex-1 space-y-1 overflow-y-auto px-4 py-6"
                aria-label="Menu utama"
            >
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Main Menu
                </p>

                {menuItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/dashboard"}
                            onClick={closeSidebar}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                }`
                            }
                        >
                            <Icon size={19} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}

                {permissions?.canManageUsers && (
                    <>
                        <div className="my-4 border-t border-slate-200" />

                        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Administration
                        </p>

                        <NavLink
                            to="/users"
                            onClick={closeSidebar}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                }`
                            }
                        >
                            <Users size={19} />
                            <span>User Management</span>
                        </NavLink>
                    </>
                )}
            </nav>

            {/* Footer */}
            <div className="shrink-0 border-t border-slate-200 p-4">
                <p className="text-xs text-slate-400">
                    StockFlow v1.0
                </p>
            </div>
        </>
    );

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
                {sidebarContent}
            </aside>

            {/* Mobile Backdrop */}
            {isSidebarOpen && (
                <button
                    type="button"
                    onClick={closeSidebar}
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    aria-label="Tutup menu navigasi"
                />
            )}

            {/* Mobile Drawer */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 lg:hidden ${
                    isSidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full"
                }`}
                aria-label="Navigasi utama"
                aria-hidden={!isSidebarOpen}
                inert={!isSidebarOpen}
            >
                {sidebarContent}
            </aside>
        </>
    );
};

export default Sidebar;
