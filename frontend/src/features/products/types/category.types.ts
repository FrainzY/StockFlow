export interface Category {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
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