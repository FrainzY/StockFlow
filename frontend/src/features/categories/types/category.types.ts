export interface Category {
    id: number;
    name: string;
    description: string;
    is_active: boolean;
}

export interface CategoryPagination {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
}

export interface CategoryApiResponse<T> {
    status: string;
    data: T;
    pagination: CategoryPagination;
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

export interface GetCategoriesParams {
    page: number;
    limit: number;
    search: string;
}

export interface GetCategoriesResponse {
    status: string;
    data: Category[];
    pagination: CategoryPagination;
}

export interface CategoryResponse {
    status: string;
    message?: string;
    data: Category;
}