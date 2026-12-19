export interface Category {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
}

export interface CategoryParams {
    page?: number;
    limit?: number;
    search?: string;
}

export interface CategoryApiResponse {
    status: string;
    data: Category[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}