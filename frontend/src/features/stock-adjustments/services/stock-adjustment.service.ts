import api from "../../../lib/api";

import type {
    StockAdjustmentResponse,
    StockAdjustmentDetailResponse,
    CreateStockAdjustmentPayload,
    CreateStockAdjustmentResponse,
    StockAdjustmentParams,
} from "../types/stock-adjustment.types";

// ============================================
// GET STOCK ADJUSTMENT HISTORY
// ============================================

export const getStockAdjustments = async (
    params: StockAdjustmentParams,
): Promise<StockAdjustmentResponse> => {
    const response = await api.get<StockAdjustmentResponse>(
        "/stock-adjustments",
        {
            params,
        },
    );

    return response.data;
};

// ============================================
// GET STOCK ADJUSTMENT DETAIL
// ============================================

export const getStockAdjustmentById = async (
    id: number,
): Promise<StockAdjustmentDetailResponse> => {
    const response = await api.get<StockAdjustmentDetailResponse>(
        `/stock-adjustments/${id}`,
    );

    return response.data;
};

// ============================================
// CREATE STOCK ADJUSTMENT
// ============================================

export const createStockAdjustment = async (
    payload: CreateStockAdjustmentPayload,
): Promise<CreateStockAdjustmentResponse> => {
    const response = await api.post<CreateStockAdjustmentResponse>(
        "/stock-adjustments",
        payload,
    );

    return response.data;
};
