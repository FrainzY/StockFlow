export type DecimalValue = string | number;

// STOCK TRANSFER HISTORY
export interface StockTransferHistory {
    id: number;
    transaction_number: string;
    status: string;

    source_warehouse_id: number;
    source_warehouse_code: string;
    source_warehouse_name: string;

    destination_warehouse_id: number;
    destination_warehouse_code: string;
    destination_warehouse_name: string;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;
    total_items: number;
    created_at: string;
}

export interface StockTransferPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface StockTransferResponse {
    data: StockTransferHistory[];
    pagination: StockTransferPagination;
}

// STOCK TRANSFER DETAIL
export interface StockTransferDetailItem {
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit_symbol: string;
    quantity: DecimalValue;
}

export interface StockTransferDetail extends StockTransferHistory {
    items: StockTransferDetailItem[];
}

export interface StockTransferDetailResponse {
    data: StockTransferDetail;
}

// CREATE STOCK TRANSFER
export interface CreateStockTransferItem {
    product_id: number;
    quantity: DecimalValue;
}

export interface CreateStockTransferPayload {
    source_warehouse_id: number;
    destination_warehouse_id: number;
    reason: string;
    notes: string;
    items: CreateStockTransferItem[];
}

export interface CreateStockTransferResponse {
    message: string;
    transaction_id: number;
}

// QUERY PARAMETERS
export interface StockTransferParams {
    page?: number;
    limit?: number;
    search?: string;
}
