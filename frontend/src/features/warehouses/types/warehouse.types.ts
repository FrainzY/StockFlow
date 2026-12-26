export interface Warehouse {
    id: number;
    code: string;
    name: string;
    location: string;
    status: string;
}

export interface WarehouseListParams {
    page: number;
    limit: number;
    search?: string;
}

export interface WarehousePagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface WarehouseApiResponse<T> {
    status: string;
    data: T;
    pagination: WarehousePagination;
}

export interface CreateWarehouseRequest {
    code: string;
    name: string;
    location: string;
}

export interface UpdateWarehouseRequest {
    code: string;
    name: string;
    location: string;
}

export interface UpdateWarehouseStatusRequest {
    is_active: boolean;
}
