import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    createCategory,
    updateCategory,
    updateCategoryStatus,
} from "../services/category.service";

import type {
    CreateCategoryRequest,
    UpdateCategoryRequest,
    UpdateCategoryStatusRequest,
} from "../types/category.types";

export const useCreateCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateCategoryRequest) =>
            createCategory(payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categories"],
            });
        },
    });
};

export const useUpdateCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateCategoryRequest;
        }) => updateCategory(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categories"],
            });
        },
    });
};

export const useUpdateCategoryStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateCategoryStatusRequest;
        }) => updateCategoryStatus(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categories"],
            });
        },
    });
};