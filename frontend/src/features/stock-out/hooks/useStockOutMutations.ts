import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { createStockOut } from "../services/stock-out.service";

import type {
    CreateStockOutPayload,
} from "../types/stock-out.types";

// ============================================
// CREATE STOCK OUT
// ============================================

export const useCreateStockOut = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateStockOutPayload) =>
            createStockOut(payload),

        onSuccess: async () => {
            await Promise.all([
                // Refresh riwayat Stock Out.
                queryClient.invalidateQueries({
                    queryKey: ["stock-out"],
                }),

                // Refresh inventory setelah stok berkurang.
                queryClient.invalidateQueries({
                    queryKey: ["inventory"],
                }),

                // Refresh dashboard.
                queryClient.invalidateQueries({
                    queryKey: ["dashboard"],
                }),

                // Refresh riwayat transaksi.
                queryClient.invalidateQueries({
                    queryKey: ["transactions"],
                }),
            ]);
        },
    });
};
