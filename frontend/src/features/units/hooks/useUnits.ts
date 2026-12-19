
import { useQuery } from "@tanstack/react-query";

import { getUnits } from "../services/unit.service";

interface UseUnitsParams {
    page: number;
    limit: number;
}

export const useUnits = ({
    page,
    limit,
}: UseUnitsParams) => {
    return useQuery({
        queryKey: ["units", page, limit],

        queryFn: () =>
            getUnits({
                page,
                limit,
            }),
    });
};
