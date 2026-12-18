import api from "../../../lib/api";

import type {
    Category,
    CategoryApiResponse,
    } from "../types/category.types";

export const getCategories = async (): Promise<Category[]> => {
    const response = await api.get<CategoryApiResponse>(
        "/categories",
        {
            params: {
                page: 1,
                limit: 100,
            },
        },
    );

    return response.data.data;
};