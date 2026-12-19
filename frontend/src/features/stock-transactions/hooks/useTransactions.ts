import { useQuery } from "@tanstack/react-query";

import {
    getTransactionDetail,
    getTransactions,
} from "../services/transaction.service";

import type {
    TransactionDetailResponse,
    TransactionParams,
    TransactionType,
} from "../types/transaction.types";

export const useTransactions = (
    params: TransactionParams = {},
) => {
    return useQuery({
        queryKey: ["transactions", params],
        queryFn: () => getTransactions(params),
    });
};

export const useTransactionDetail = (
    type: TransactionType | null,
    id: number | null,
) => {
    return useQuery<TransactionDetailResponse>({
        queryKey: ["transaction-detail", type, id],
        queryFn: () => {
            if (type === null || id === null) {
                throw new Error("Transaksi tidak ditemukan.");
            }

            return getTransactionDetail(type, id);
        },
        enabled: type !== null && id !== null,
    });
};
