
export interface Warehouse {
    id: number;
    code: string;
    name: string;
    location: string;
    status: string;
}

export interface WarehouseMeta {
    page: number;
    limit: number;
    total: number;
}

export interface WarehouseApiResponse<T> {
    status: string;
    data: T;
    meta: WarehouseMeta;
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
