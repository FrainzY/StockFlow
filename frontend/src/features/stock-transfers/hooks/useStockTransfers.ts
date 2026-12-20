import { useQuery } from "@tanstack/react-query";

import {
    getStockTransfers,
    getStockTransferById,
} from "../services/stock-transfer.service";

import type {
    StockTransferParams,
} from "../types/stock-transfer.types";

export const useStockTransfers = ({
    page,
    limit,
    search = "",
}: StockTransferParams) => {
    return useQuery({
        queryKey: ["stock-transfers", page, limit, search],
        queryFn: () =>
            getStockTransfers({
                page,
                limit,
                search,
            }),
        placeholderData: (previousData) => previousData,
    });
};

export const useStockTransferDetail = (id: number) => {
    return useQuery({
        queryKey: ["stock-transfer-detail", id],
        queryFn: () => getStockTransferById(id),
        enabled: id > 0,
    });
};
