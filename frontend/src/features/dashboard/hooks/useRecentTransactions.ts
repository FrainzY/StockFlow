import { useQuery } from "@tanstack/react-query";

import { getRecentTransactions } from "../services/dashboard.service";

export const useRecentTransactions = () => {
    return useQuery({
        queryKey: ["dashboard", "recent-transactions"],
        queryFn: getRecentTransactions,
    });
};