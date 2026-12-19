import api from "../../../lib/api";

import type {
    Category,
    CategoryApiResponse,
    CategoryMeta,
    CreateCategoryRequest,
    UpdateCategoryRequest,
    UpdateCategoryStatusRequest,
} from "../types/category.types";

interface GetCategoriesParams {
    page: number;
    limit: number;
    search: string;
}

interface GetCategoriesResponse {
    status: string;
    data: Category[];
    meta: CategoryMeta;
}

interface CategoryResponse {
    status: string;
    message?: string;
    data: Category;
}

export const getCategories = async (
    params: GetCategoriesParams
): Promise<GetCategoriesResponse> => {
    const response = await api.get<CategoryApiResponse<Category[]>>(
        "/categories",
        { params }
    );

    return response.data;
};

export const getCategoryById = async (
    id: number
): Promise<CategoryResponse> => {
    const response = await api.get<CategoryResponse>(
        `/categories/${id}`
    );

    return response.data;
};

export const createCategory = async (
    payload: CreateCategoryRequest
): Promise<CategoryResponse> => {
    const response = await api.post<CategoryResponse>(
        "/categories",
        payload
    );

    return response.data;
};

export const updateCategory = async (
    id: number,
    payload: UpdateCategoryRequest
): Promise<CategoryResponse> => {
    const response = await api.put<CategoryResponse>(
        `/categories/${id}`,
        payload
    );

    return response.data;
};

export const updateCategoryStatus = async (
    id: number,
    payload: UpdateCategoryStatusRequest
): Promise<CategoryResponse> => {
    const response = await api.patch<CategoryResponse>(
        `/categories/${id}/status`,
        payload
    );

    return response.data;
};