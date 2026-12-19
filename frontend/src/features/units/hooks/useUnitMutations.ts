
import {
    useMutation,
    useQueryClient,
} from "@tanstack/react-query";

import {
    createUnit,
    updateUnit,
    updateUnitStatus,
} from "../services/unit.service";

import type {
    CreateUnitRequest,
    UpdateUnitRequest,
    UpdateUnitStatusRequest,
} from "../types/unit.types";

export const useCreateUnit = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateUnitRequest) =>
            createUnit(payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["units"],
            });
        },
    });
};

export const useUpdateUnit = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateUnitRequest;
        }) => updateUnit(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["units"],
            });
        },
    });
};

export const useUpdateUnitStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: UpdateUnitStatusRequest;
        }) => updateUnitStatus(id, payload),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["units"],
            });
        },
    });
};
