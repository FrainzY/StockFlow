import api from "../../../lib/api";

import type {
    StockTransferResponse,
    StockTransferDetailResponse,
    CreateStockTransferPayload,
    CreateStockTransferResponse,
    StockTransferParams,
} from "../types/stock-transfer.types";

export const getStockTransfers = async (
    params: StockTransferParams,
): Promise<StockTransferResponse> => {
    const response = await api.get<StockTransferResponse>(
        "/stock-transfers",
        { params },
    );

    return response.data;
};

export const getStockTransferById = async (
    id: number,
): Promise<StockTransferDetailResponse> => {
    const response = await api.get<StockTransferDetailResponse>(
        `/stock-transfers/${id}`,
    );

    return response.data;
};

export const createStockTransfer = async (
    payload: CreateStockTransferPayload,
): Promise<CreateStockTransferResponse> => {
    const response = await api.post<CreateStockTransferResponse>(
        "/stock-transfers",
        payload,
    );

    return response.data;
};
