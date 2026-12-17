import api from "../../../lib/api";

import type {
    DashboardListApiResponse,
    DashboardPagination,
    DashboardSummary,
    LowStockProduct,
    DashboardApiResponse,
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