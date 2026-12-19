export interface Category {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
}

export interface CategoryMeta {
    page: number;
    limit: number;
    total: number;
}

export interface CategoryApiResponse<T> {
    status: string;
    data: T;
    meta: CategoryMeta;
}

export interface CreateCategoryRequest {
    name: string;
    description: string;
}

export interface UpdateCategoryRequest {
    name: string;
    description: string;
}

export interface UpdateCategoryStatusRequest {
    is_active: boolean;
}