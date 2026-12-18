export interface Unit {
    id: number;
    name: string;
    symbol: string;
    is_active: boolean;
}

export interface UnitApiResponse {
    status: string;
    data: Unit[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}