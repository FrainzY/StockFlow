export interface Inventory {
    id: number;
    product_id: number;
    product_sku: string;
    product_name: string;
    category_name: string;
    unit_name: string;
    unit_symbol: string;
    min_stock: string;
    warehouse_id: number;
    warehouse_code: string;
    warehouse_name: string;
    quantity: string;
    updated_at: string;
}

export interface InventoryMeta {
    page: number;
    limit: number;
    total: number;
}

export interface InventoryApiResponse {
    status: string;
    data: Inventory[];
    meta: InventoryMeta;
}

export interface InventoryDetailApiResponse {
    status: string;
    data: Inventory;
}

export interface InventoryListParams {
    page: number;
    limit: number;
    search?: string;
}

export interface InventoryListApiResponse {
    status: string;
    data: Inventory[];
}