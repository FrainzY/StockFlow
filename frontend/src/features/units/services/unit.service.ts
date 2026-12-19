
import api from "../../../lib/api";

import type {
    Unit,
    UnitApiResponse,
    CreateUnitRequest,
    UpdateUnitRequest,
    UpdateUnitStatusRequest,
} from "../types/unit.types";

interface GetUnitsParams {
    page: number;
    limit: number;
}

export const getUnits = async (
    params: GetUnitsParams
): Promise<UnitApiResponse<Unit[]>> => {
    const response = await api.get("/units", {
        params,
    });

    return response.data;
};

export const getUnitById = async (
    id: number
): Promise<{ status: string; data: Unit }> => {
    const response = await api.get(`/units/${id}`);

    return response.data;
};

export const createUnit = async (
    payload: CreateUnitRequest
): Promise<{ status: string; message: string; data: Unit }> => {
    const response = await api.post("/units", payload);

    return response.data;
};

export const updateUnit = async (
    id: number,
    payload: UpdateUnitRequest
): Promise<{ status: string; message: string; data: Unit }> => {
    const response = await api.put(`/units/${id}`, payload);

    return response.data;
};

export const updateUnitStatus = async (
    id: number,
    payload: UpdateUnitStatusRequest
): Promise<{ status: string; message: string; data: Unit }> => {
    const response = await api.patch(
        `/units/${id}/status`,
        payload
    );

    return response.data;
};
