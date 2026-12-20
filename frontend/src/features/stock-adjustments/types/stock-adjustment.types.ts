export type DecimalValue = string | number;

// ============================================
// STOCK ADJUSTMENT HISTORY
// ============================================

export interface StockAdjustmentHistory {
    id: number;
    transaction_number: string;
    status: string;

    warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;

    total_items: number;
    created_at: string;
}

export interface StockAdjustmentPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface StockAdjustmentResponse {
    status: string;
    data: StockAdjustmentHistory[];
    pagination: StockAdjustmentPagination;
}

// ============================================
// STOCK ADJUSTMENT DETAIL
// ============================================

export interface StockAdjustmentDetailItem {
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit_symbol: string;

    quantity_change: DecimalValue;
    balance_after: DecimalValue;
    actual_quantity: DecimalValue;
}

export interface StockAdjustmentDetail {
    id: number;
    transaction_number: string;
    status: string;

    warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;
    created_at: string;

    items: StockAdjustmentDetailItem[];
}

export interface StockAdjustmentDetailResponse {
    status: string;
    data: StockAdjustmentDetail;
}

// ============================================
// CREATE STOCK ADJUSTMENT
// ============================================

export interface CreateStockAdjustmentItem {
    product_id: number;
    actual_quantity: DecimalValue;
}

export interface CreateStockAdjustmentPayload {
    warehouse_id: number;
    reason: string;
    notes: string;
    items: CreateStockAdjustmentItem[];
}

export interface CreateStockAdjustmentResponse {
    status: string;
    message: string;
    data: {
        transaction_id: number;
    };
}

// ============================================
// QUERY PARAMETERS
// ============================================

export interface StockAdjustmentParams {
    page?: number;
    limit?: number;
    search?: string;
}
