import { useQuery } from "@tanstack/react-query";

import {
    getInventories,
    getInventoryById,
    getInventoryByProductId,
    getInventoryByWarehouseId,
} from "../services/inventory.service";

interface UseInventoriesParams {
    page: number;
    limit: number;
    search?: string;
}

export const useInventories = ({
    page,
    limit,
    search = "",
}: UseInventoriesParams) => {
    return useQuery({
        queryKey: ["inventory", page, limit, search],
        queryFn: () =>
            getInventories({
                page,
                limit,
                search,
            }),
        placeholderData: (previousData) => previousData,
    });
};

export const useInventoryById = (id: number) => {
    return useQuery({
        queryKey: ["inventory", "detail", id],
        queryFn: () => getInventoryById(id),
        enabled: id > 0,
    });
};

export const useInventoryByProductId = (productId: number) => {
    return useQuery({
        queryKey: ["inventory", "product", productId],
        queryFn: () => getInventoryByProductId(productId),
        enabled: productId > 0,
    });
};

export const useInventoryByWarehouseId = (warehouseId: number) => {
    return useQuery({
        queryKey: ["inventory", "warehouse", warehouseId],
        queryFn: () => getInventoryByWarehouseId(warehouseId),
        enabled: warehouseId > 0,
    });
};
