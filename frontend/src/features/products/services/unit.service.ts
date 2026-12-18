import api from "../../../lib/api";

import type {
    Unit,
    UnitApiResponse,
} from "../types/unit.types";

export const getUnits = async (): Promise<Unit[]> => {
    const response = await api.get<UnitApiResponse>(
        "/units",
        {
            params: {
                page: 1,
                limit: 100,
            },
        },
    );

    return response.data.data;
};