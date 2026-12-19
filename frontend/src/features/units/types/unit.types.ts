
export interface Unit {
    id: number;
    name: string;
    symbol: string;
    is_active: boolean;
}

export interface UnitMeta {
    page: number;
    limit: number;
    total: number;
}

export interface UnitApiResponse<T> {
    status: string;
    data: T;
    meta: UnitMeta;
}

export interface CreateUnitRequest {
    name: string;
    symbol: string;
}

export interface UpdateUnitRequest {
    name: string;
    symbol: string;
}

export interface UpdateUnitStatusRequest {
    is_active: boolean;
}
