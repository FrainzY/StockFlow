export type DecimalValue = string | number;

// ============================================
// STOCK OUT HISTORY
// ============================================

export interface StockOutHistory {
    id: number;
    transaction_number: string;
    status: string;

    source_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;

    total_items: number;
    created_at: string;
}

export interface StockOutPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface StockOutResponse {
    data: StockOutHistory[];
    pagination: StockOutPagination;
}

// ============================================
// STOCK OUT DETAIL
// ============================================

export interface StockOutDetailItem {
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit_symbol: string;
    quantity: DecimalValue;
}

export interface StockOutDetail {
    id: number;
    transaction_number: string;
    status: string;

    source_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;
    created_at: string;

    items: StockOutDetailItem[];
}

export interface StockOutDetailResponse {
    data: StockOutDetail;
}

// ============================================
// CREATE STOCK OUT
// ============================================

export interface CreateStockOutItem {
    product_id: number;
    quantity: DecimalValue;
}

export interface CreateStockOutPayload {
    source_warehouse_id: number;
    reason: string;
    notes: string;
    items: CreateStockOutItem[];
}

export interface CreateStockOutResponse {
    message: string;
    transaction_id: number;
}

// ============================================
// QUERY PARAMETERS
// ============================================

export interface StockOutParams {
    page?: number;
    limit?: number;
    search?: string;
}
