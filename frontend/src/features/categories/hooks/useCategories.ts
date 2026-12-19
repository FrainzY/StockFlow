import { useQuery } from "@tanstack/react-query";

import { getCategories } from "../services/category.service";

interface UseCategoriesParams {
    page: number;
    limit: number;
    search: string;
}

export const useCategories = ({
    page,
    limit,
    search,
}: UseCategoriesParams) => {
    return useQuery({
        queryKey: ["categories", page, limit, search ],
        queryFn: () => getCategories({ page, limit, search }),
    });
};