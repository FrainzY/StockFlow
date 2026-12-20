import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import { createStockIn } from "../services/stock-in.service";

import type {
    CreateStockInPayload,
} from "../types/stock-in.types";

export const useCreateStockIn = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateStockInPayload) =>
            createStockIn(payload),

        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["stock-in"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["inventory"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["dashboard"],
                }),
            ]);
        },
    });
};
