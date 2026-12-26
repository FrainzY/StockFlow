export interface Unit {
    id: number;
    name: string;
    symbol: string;
    is_active: boolean;
}

export interface GetUnitsParams {
    page: number;
    limit: number;
}

export interface UnitPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface UnitApiResponse<T> {
    status: string;
    data: T;
    pagination: UnitPagination;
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
