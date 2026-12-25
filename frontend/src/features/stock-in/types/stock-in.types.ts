export type DecimalValue = string | number;

// STOCK IN HISTORY
export interface StockInHistory {
    id: number;
    transaction_number: string;
    status: string;

    destination_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;

    total_items: number;
    created_at: string;
}

export interface StockInPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface StockInResponse {
    data: StockInHistory[];
    pagination: StockInPagination;
}

// STOCK IN DETAIL
export interface StockInDetailItem {
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit_symbol: string;
    quantity: DecimalValue;
}

export interface StockInDetail {
    id: number;
    transaction_number: string;
    status: string;

    destination_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;
    created_at: string;

    items: StockInDetailItem[];
}

export interface StockInDetailResponse {
    data: StockInDetail;
}

// CREATE STOCK IN
export interface CreateStockInItem {
    product_id: number;
    quantity: DecimalValue;
}

export interface CreateStockInPayload {
    destination_warehouse_id: number;
    reason: string;
    notes: string;
    items: CreateStockInItem[];
}

export interface CreateStockInResponse {
    message: string;
    transaction_id: number;
}

// QUERY PARAMETERS
export interface StockInParams {
    page?: number;
    limit?: number;
    search?: string;
}
