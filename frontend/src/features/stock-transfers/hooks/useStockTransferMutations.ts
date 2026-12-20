import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createStockTransfer } from "../services/stock-transfer.service";

import type {
    CreateStockTransferPayload,
} from "../types/stock-transfer.types";

export const useCreateStockTransfer = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateStockTransferPayload) =>
            createStockTransfer(payload),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["stock-transfers"],
                }),

                queryClient.invalidateQueries({
                    queryKey: ["stock-transfer-detail"],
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
