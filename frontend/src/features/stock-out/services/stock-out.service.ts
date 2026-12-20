import api from "../../../lib/api";

import type {
    CreateStockOutPayload,
    CreateStockOutResponse,
    StockOutDetailResponse,
    StockOutParams,
    StockOutResponse,
} from "../types/stock-out.types";

// ============================================
// GET STOCK OUT HISTORY
// ============================================

export const getStockOutHistory = async (
    params: StockOutParams = {},
): Promise<StockOutResponse> => {
    const response = await api.get<StockOutResponse>(
        "/stock-out",
        {
            params,
        },
    );

    return response.data;
};

// ============================================
// GET STOCK OUT DETAIL
// ============================================

export const getStockOutDetail = async (
    id: number,
): Promise<StockOutDetailResponse> => {
    const response = await api.get<StockOutDetailResponse>(
        `/stock-out/${id}`,
    );

    return response.data;
};

// ============================================
// CREATE STOCK OUT
// ============================================

export const createStockOut = async (
    payload: CreateStockOutPayload,
): Promise<CreateStockOutResponse> => {
    const response = await api.post<CreateStockOutResponse>(
        "/stock-out",
        payload,
    );

    return response.data;
};
