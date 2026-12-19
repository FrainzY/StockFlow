
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
    createWarehouse,
    updateWarehouse,
    updateWarehouseStatus,
} from "../services/warehouse.service";

import type {
    CreateWarehouseRequest,
    UpdateWarehouseRequest,
    UpdateWarehouseStatusRequest,
} from "../types/warehouse.types";

export const useWarehouseMutations = () => {
    const queryClient = useQueryClient();

    const createMutation = useMutation({
        mutationFn: (data: CreateWarehouseRequest) =>
            createWarehouse(data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["warehouses"],
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: number;
            data: UpdateWarehouseRequest;
        }) => updateWarehouse(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["warehouses"],
            });
        },
    });

    const updateStatusMutation = useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: number;
            data: UpdateWarehouseStatusRequest;
        }) => updateWarehouseStatus(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["warehouses"],
            });
        },
    });

    return {
        createWarehouse: createMutation,
        updateWarehouse: updateMutation,
        updateWarehouseStatus: updateStatusMutation,
    };
};
