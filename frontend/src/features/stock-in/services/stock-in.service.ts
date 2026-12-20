import api from "../../../lib/api";

import type {
    CreateStockInPayload,
    CreateStockInResponse,
    StockInDetailResponse,
    StockInParams,
    StockInResponse,
} from "../types/stock-in.types";

export const getStockInHistory = async (
    params: StockInParams = {},
): Promise<StockInResponse> => {
    const response = await api.get<StockInResponse>(
        "/stock-in",
        {
            params,
        },
    );

    return response.data;
};

export const getStockInDetail = async (
    id: number,
): Promise<StockInDetailResponse> => {
    const response = await api.get<StockInDetailResponse>(
        `/stock-in/${id}`,
    );

    return response.data;
};

export const createStockIn = async (
    payload: CreateStockInPayload,
): Promise<CreateStockInResponse> => {
    const response = await api.post<CreateStockInResponse>(
        "/stock-in",
        payload,
    );

    return response.data;
};
