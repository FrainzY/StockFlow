import api from "../../../lib/api";

import type {
    DashboardApiResponse,
    DashboardListApiResponse,
    DashboardPagination,
    DashboardSummary,
    LowStockProduct,
    RecentTransaction,
} from "../types/dashboard.types";

export const getDashboardSummary = async (): Promise<DashboardSummary> => {
    const response = await api.get<DashboardApiResponse<DashboardSummary>>(
        "/dashboard/summary",
    );

    return response.data.data;
};

export const getLowStockProducts = async (): Promise<{
    products: LowStockProduct[];
    pagination: DashboardPagination;
}> => {
    const response = await api.get<
        DashboardListApiResponse<LowStockProduct[]>
    >("/dashboard/low-stock");

    return {
        products: response.data.data,
        pagination: response.data.pagination,
    };
};

export const getRecentTransactions = async (): Promise<{
    transactions: RecentTransaction[];
    pagination: DashboardPagination;
}> => {
    const response = await api.get<
        DashboardListApiResponse<RecentTransaction[]>
    >("/dashboard/recent-transactions");

    return {
        transactions: response.data.data,
        pagination: response.data.pagination,
    };
};