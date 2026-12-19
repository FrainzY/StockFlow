
export type TransactionType =
    | "IN"
    | "OUT"
    | "ADJUSTMENT"
    | "TRANSFER";

export type TransactionStatus =
    | "POSTED"
    | "CANCELLED";

export interface Transaction {
    id: number;
    transaction_number: string;
    type: TransactionType;
    status: TransactionStatus;

    source_warehouse_id: number | null;
    source_warehouse_code: string | null;
    source_warehouse_name: string | null;

    destination_warehouse_id: number | null;
    destination_warehouse_code: string | null;
    destination_warehouse_name: string | null;

    created_by: number;
    created_by_name: string;

    reason: string;
    notes: string;
    total_items: number;
    created_at: string;
}

export interface TransactionPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface TransactionResponse {
    data: Transaction[];
    pagination: TransactionPagination;
}

export interface TransactionParams {
    page?: number;
    limit?: number;
    search?: string;
    type?: TransactionType | "";
}

export type DecimalValue = string | number;

export interface TransactionDetailItem {
    id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit_symbol: string;
}

export interface StockInDetailItem extends TransactionDetailItem {
    quantity: DecimalValue;
}

export interface StockOutDetailItem extends TransactionDetailItem {
    quantity: DecimalValue;
}

export interface StockAdjustmentDetailItem extends TransactionDetailItem {
    quantity_change: DecimalValue;
    balance_after: DecimalValue;
    actual_quantity: DecimalValue;
}

export interface StockTransferDetailItem extends TransactionDetailItem {
    quantity: DecimalValue;
}

interface TransactionDetailBase {
    id: number;
    transaction_number: string;
    status: TransactionStatus;
    created_by: number;
    created_by_name: string;
    reason: string;
    notes: string;
    created_at: string;
}

export interface StockInDetail extends TransactionDetailBase {
    destination_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;
    items: StockInDetailItem[];
}

export interface StockOutDetail extends TransactionDetailBase {
    source_warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;
    items: StockOutDetailItem[];
}

export interface StockAdjustmentDetail extends TransactionDetailBase {
    warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;
    items: StockAdjustmentDetailItem[];
}

export interface StockTransferDetail extends TransactionDetailBase {
    source_warehouse_id: number;
    source_warehouse_code: string;
    source_warehouse_name: string;
    destination_warehouse_id: number;
    destination_warehouse_code: string;
    destination_warehouse_name: string;
    total_items: number;
    items: StockTransferDetailItem[];
}

export type TransactionDetail =
    | StockInDetail
    | StockOutDetail
    | StockAdjustmentDetail
    | StockTransferDetail;

export interface TransactionDetailResponse {
    data: TransactionDetail;
}