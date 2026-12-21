import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    createUser,
    updateUser,
    updateUserStatus,
} from "../services/user.service";

import type {
    CreateUserRequest,
    UpdateUserRequest,
    UpdateUserStatusRequest,
} from "../types/user.types";

export const useCreateUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateUserRequest) =>
            createUser(payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
};

export const useUpdateUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateUserRequest;
        }) => updateUser(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
};

export const useUpdateUserStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateUserStatusRequest;
        }) => updateUserStatus(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
};
