import { useQuery } from "@tanstack/react-query";

import {
    getStockInDetail,
    getStockInHistory,
} from "../services/stock-in.service";

import type { StockInParams } from "../types/stock-in.types";

export const useStockIn = (
    params: StockInParams = {},
) => {
    return useQuery({
        queryKey: ["stock-in", params],
        queryFn: () => getStockInHistory(params),
        placeholderData: (previousData) => previousData,
    });
};

export const useStockInDetail = (
    id: number | null,
) => {
    return useQuery({
        queryKey: ["stock-in-detail", id],
        queryFn: () => getStockInDetail(id!),
        enabled: id !== null,
    });
};
