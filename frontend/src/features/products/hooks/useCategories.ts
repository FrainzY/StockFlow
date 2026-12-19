import { useQuery, keepPreviousData } from "@tanstack/react-query";

import { getCategories } from "../services/category.service";

import type { CategoryParams } from "../types/category.types";

export const useCategories = (
    params: CategoryParams = {},
) => {
    return useQuery({
        queryKey: ["categories", params],
        queryFn: () => getCategories(params),
        placeholderData: keepPreviousData,
    });
};