import { useQuery } from "@tanstack/react-query";

import {
    getStockAdjustments,
    getStockAdjustmentById,
} from "../services/stock-adjustment.service";

import type { StockAdjustmentParams } from "../types/stock-adjustment.types";

// ============================================
// GET STOCK ADJUSTMENT HISTORY
// ============================================

export const useStockAdjustments = ({
    page,
    limit,
    search = "",
}: StockAdjustmentParams) => {
    return useQuery({
        queryKey: ["stock-adjustments", page, limit, search],
        queryFn: () =>
            getStockAdjustments({
                page,
                limit,
                search,
            }),
        placeholderData: (previousData) => previousData,
    });
};

// ============================================
// GET STOCK ADJUSTMENT DETAIL
// ============================================

export const useStockAdjustmentDetail = (id: number) => {
    return useQuery({
        queryKey: ["stock-adjustment-detail", id],
        queryFn: () => getStockAdjustmentById(id),
        enabled: id > 0,
    });
};
