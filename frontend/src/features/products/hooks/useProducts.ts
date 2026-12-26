import { useQuery } from "@tanstack/react-query";

import { getProducts } from "../services/product.service";

import type { ProductsParams } from "../types/product.types";

export const useProducts = (params: ProductsParams = {}) => {
    return useQuery({
        queryKey: ["products", params],
        queryFn: () => getProducts(params),
        placeholderData: (previousData) => previousData,
    });
};