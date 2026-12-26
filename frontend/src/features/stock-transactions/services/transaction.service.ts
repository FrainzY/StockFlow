import api from "../../../lib/api";

import type {
    TransactionDetailResponse,
    TransactionParams,
    TransactionResponse,
    TransactionType,
} from "../types/transaction.types";

export const getTransactions = async (
    params: TransactionParams = {},
): Promise<TransactionResponse> => {
    const response = await api.get<TransactionResponse>(
        "/transactions",
        {
            params,
        },
    );

    return response.data;
};

export const getTransactionDetail = async (
    type: TransactionType,
    id: number,
): Promise<TransactionDetailResponse> => {
    const endpoint = (() => {
        switch (type) {
            case "IN":
                return `/stock-in/${id}`;

            case "OUT":
                return `/stock-out/${id}`;

            case "ADJUSTMENT":
                return `/stock-adjustments/${id}`;

            case "TRANSFER":
                return `/stock-transfers/${id}`;

            default:
                throw new Error("Jenis transaksi tidak valid.");
        }
    })();

    const response = await api.get<TransactionDetailResponse>(
        endpoint,
    );

    return response.data;
};
