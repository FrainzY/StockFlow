import { useQuery } from "@tanstack/react-query";

import { getLowStockProducts } from "../services/dashboard.service";

export const useLowStockProducts = () => {
    return useQuery({
        queryKey: ["dashboard", "low-stock"],
        queryFn: getLowStockProducts,
    });
};