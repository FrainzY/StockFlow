import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateProduct } from "../services/product.service";

import type { UpdateProductRequest } from "../types/product.types";

interface UpdateProductVariables {
    id: number;
    payload: UpdateProductRequest;
}

export const useUpdateProduct = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, payload }: UpdateProductVariables) =>
            updateProduct(id, payload),

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["products"],
            });
        },
    });
};
