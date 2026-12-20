import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateProductStatus } from "../services/product.service";

import type { UpdateProductStatusRequest } from "../types/product.types";

interface UpdateProductStatusVariables {
    id: number;
    payload: UpdateProductStatusRequest;
}

export const useUpdateProductStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, payload }: UpdateProductStatusVariables) =>
            updateProductStatus(id, payload),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["products"],
            });
        },
    });
};
