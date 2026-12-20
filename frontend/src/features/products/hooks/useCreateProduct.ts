import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createProduct } from "../services/product.service";

export const useCreateProduct = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createProduct,

        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["products"],
            });
        },
    });
};