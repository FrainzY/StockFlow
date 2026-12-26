import api from "../../../lib/api";

import type {
    Category,
    CategoryApiResponse,
    CreateCategoryRequest,
    UpdateCategoryRequest,
    UpdateCategoryStatusRequest,
    GetCategoriesParams,
    GetCategoriesResponse,
    CategoryResponse
} from "../types/category.types";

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