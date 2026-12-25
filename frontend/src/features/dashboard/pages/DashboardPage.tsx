import {
    Package,
    Warehouse,
    Boxes,
    AlertTriangle,
} from "lucide-react";

import { useDashboardSummary } from "../hooks/useDashboardSummary";
import StatCard from "../components/StatCard";
import LowStockTable from "../components/LowStockTable";
import RecentTransactions from "../components/RecentTransactions";

const DashboardPage = () => {
    const {
        data: summary,
        isPending,
        isError,
        error,
    } = useDashboardSummary();

    if (isPending) {
        return (
            <div className="flex min-h-64 items-center justify-center">
                <p className="text-sm text-slate-500">
                    Memuat data dashboard...
                </p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-600">
                    Gagal mengambil data dashboard: {error.message}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Introduction */}
            <div>
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Dashboard Overview
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Monitor your inventory performance and activities.
                </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
                <StatCard
                    title="Total Products"
                    value={summary.total_products}
                    description="Products registered in system"
                    icon={Package}
                    iconColor="text-blue-600"
                    iconBackground="bg-blue-50"
                />

                <StatCard
                    title="Total Warehouses"
                    value={summary.total_warehouses}
                    description="Active warehouse locations"
                    icon={Warehouse}
                    iconColor="text-violet-600"
                    iconBackground="bg-violet-50"
                />

                <StatCard
                    title="Total Stock"
                    value={summary.total_stock}
                    description="Total inventory quantity"
                    icon={Boxes}
                    iconColor="text-cyan-600"
                    iconBackground="bg-cyan-50"
                />

                <StatCard
                    title="Low Stock Products"
                    value={summary.low_stock_products}
                    description="Products requiring attention"
                    icon={AlertTriangle}
                    iconColor="text-amber-600"
                    iconBackground="bg-amber-50"
                />
            </div>

            {/* Low Stock Table */}
            <LowStockTable />

            {/* Recent Transactions */}
            <RecentTransactions />
        </div>
    );
};

export default DashboardPage;
