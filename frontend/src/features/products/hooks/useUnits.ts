import { useQuery } from "@tanstack/react-query";

import { getUnits } from "../services/unit.service";

export const useUnits = () => {
    return useQuery({
        queryKey: ["units"],
        queryFn: getUnits,
    });
};