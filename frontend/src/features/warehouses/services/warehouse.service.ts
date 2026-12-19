
import api from "../../../lib/api";

import type {
    Warehouse,
    WarehouseApiResponse,
    CreateWarehouseRequest,
    UpdateWarehouseRequest,
    UpdateWarehouseStatusRequest,
} from "../types/warehouse.types";

interface WarehouseListParams {
    page: number;
    limit: number;
    search?: string;
}

export const getWarehouses = async (
    params: WarehouseListParams,
): Promise<WarehouseApiResponse<Warehouse[]>> => {
    const response = await api.get("/warehouses", {
        params,
    });

    return response.data;
};

export const getWarehouseById = async (
    id: number,
): Promise<{ status: string; data: Warehouse }> => {
    const response = await api.get(`/warehouses/${id}`);

    return response.data;
};

export const createWarehouse = async (
    data: CreateWarehouseRequest,
): Promise<{ status: string; message: string; data: Warehouse }> => {
    const response = await api.post("/warehouses", data);

    return response.data;
};

export const updateWarehouse = async (
    id: number,
    data: UpdateWarehouseRequest,
): Promise<{ status: string; message: string; data: Warehouse }> => {
    const response = await api.put(`/warehouses/${id}`, data);

    return response.data;
};

export const updateWarehouseStatus = async (
    id: number,
    data: UpdateWarehouseStatusRequest,
): Promise<{ status: string; message: string; data: Warehouse }> => {
    const response = await api.patch(`/warehouses/${id}/status`, data);

    return response.data;
};
