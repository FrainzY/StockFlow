import api from "../../../lib/api";

import type {
    CategoryApiResponse,
    CategoryParams,
} from "../types/category.types";

export const getCategories = async (
    params: CategoryParams = {},
): Promise<CategoryApiResponse> => {
    const response = await api.get<CategoryApiResponse>(
        "/categories",
        {
            params,
        },
    );

    return response.data;
};
