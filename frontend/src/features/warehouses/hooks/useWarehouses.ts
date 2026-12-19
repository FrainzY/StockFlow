
import { useQuery } from "@tanstack/react-query";

import { getWarehouses } from "../services/warehouse.service";

interface UseWarehousesParams {
    page: number;
    limit: number;
    search?: string;
}

export const useWarehouses = ({
    page,
    limit,
    search = "",
}: UseWarehousesParams) => {
    return useQuery({
        queryKey: ["warehouses", page, limit, search],
        queryFn: () =>
            getWarehouses({
                page,
                limit,
                search,
            }),
    });
};
