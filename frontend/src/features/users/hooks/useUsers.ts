import { useQuery, keepPreviousData } from "@tanstack/react-query";

import { getUsers } from "../services/user.service";

import type { UserParams } from "../types/user.types";

export const useUsers = (
    params: UserParams = {},
) => {
    return useQuery({
        queryKey: ["users", params],
        queryFn: () => getUsers(params),
        placeholderData: keepPreviousData,
    });
};
