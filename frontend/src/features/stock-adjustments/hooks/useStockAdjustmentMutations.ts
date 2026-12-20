import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createStockAdjustment } from "../services/stock-adjustment.service";

import type {
    CreateStockAdjustmentPayload,
} from "../types/stock-adjustment.types";

export const useCreateStockAdjustment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateStockAdjustmentPayload) =>
            createStockAdjustment(payload),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["stock-adjustments"],
                }),

                queryClient.invalidateQueries({
                    queryKey: ["inventory"],
                }),

                queryClient.invalidateQueries({
                    queryKey: ["dashboard"],
                }),

                queryClient.invalidateQueries({
                    queryKey: ["transactions"],
                }),
            ]);
        },
    });
};
