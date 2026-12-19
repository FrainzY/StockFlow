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
    let endpoint = "";

    switch (type) {
        case "IN":
            endpoint = `/stock-in/${id}`;
            break;

        case "OUT":
            endpoint = `/stock-out/${id}`;
            break;

        case "ADJUSTMENT":
            endpoint = `/stock-adjustments/${id}`;
            break;

        case "TRANSFER":
            endpoint = `/stock-transfers/${id}`;
            break;

        default:
            throw new Error("Jenis transaksi tidak valid.");
    }

    const response = await api.get<TransactionDetailResponse>(
        endpoint,
    );

    return response.data;
};