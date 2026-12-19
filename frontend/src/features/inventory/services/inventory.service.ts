
import api from "../../../lib/api";

import type {
    Inventory,
    InventoryApiResponse,
    InventoryDetailApiResponse,
    InventoryListParams,
} from "../types/inventory.types";

export const getInventories = async (
    params: InventoryListParams,
): Promise<InventoryApiResponse> => {
    const response = await api.get("/inventory", {
        params,
    });

    return response.data;
};

export const getInventoryById = async (
    id: number,
): Promise<InventoryDetailApiResponse> => {
    const response = await api.get(`/inventory/${id}`);

    return response.data;
};

export const getInventoryByProductId = async (
    productId: number,
): Promise<{ status: string; data: Inventory[] }> => {
    const response = await api.get(
        `/inventory/product/${productId}`,
    );

    return response.data;
};

export const getInventoryByWarehouseId = async (
    warehouseId: number,
): Promise<{ status: string; data: Inventory[] }> => {
    const response = await api.get(
        `/inventory/warehouse/${warehouseId}`,
    );

    return response.data;
};
