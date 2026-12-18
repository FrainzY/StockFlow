export interface DashboardSummary {
    total_products: number;
    total_warehouses: number;
    total_stock: string;
    low_stock_products: number;
    total_stock_in: number;
    total_stock_out: number;
    total_adjustments: number;
    total_transfers: number;
}

export interface DashboardApiResponse<T> {
    status: string;
    message: string;
    data: T;
}

export interface LowStockProduct {
    product_id: number;
    sku: string;
    product_name: string;
    category_name: string;
    unit_symbol: string;
    min_stock: string;
    current_stock: string;
    shortage: string;
}

export interface DashboardPagination {
    limit: number;
    offset: number;
    total: number;
}
export interface DashboardListApiResponse<T> {
    status: string;
    message: string;
    data: T;
    pagination: DashboardPagination;
}

export interface RecentTransaction {
    id: number;
    transaction_number: string;
    type: "IN" | "OUT" | "ADJUSTMENT" | "TRANSFER";
    status: "POSTED";
    source_warehouse: string;
    destination_warehouse: string | null;
    created_by: string;
    reason: string;
    created_at: string;
}