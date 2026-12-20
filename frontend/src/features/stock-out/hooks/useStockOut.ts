import { useQuery } from "@tanstack/react-query";

import {
    getStockOutDetail,
    getStockOutHistory,
} from "../services/stock-out.service";

import type { StockOutParams } from "../types/stock-out.types";

// ============================================
// STOCK OUT HISTORY
// ============================================

export const useStockOut = (
    params: StockOutParams = {},
) => {
    return useQuery({
        queryKey: ["stock-out", params],
        queryFn: () => getStockOutHistory(params),
        placeholderData: (previousData) => previousData,
    });
};

// ============================================
// STOCK OUT DETAIL
// ============================================

export const useStockOutDetail = (
    id: number | null,
) => {
    return useQuery({
        queryKey: ["stock-out-detail", id],
        queryFn: () => getStockOutDetail(id!),
        enabled: id !== null,
    });
};
