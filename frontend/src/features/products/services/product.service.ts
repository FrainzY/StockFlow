import api from "../../../lib/api";

import type {
    Product,
    ProductApiResponse,
    ProductMeta,
    CreateProductRequest,
} from "../types/product.types";

export interface GetProductsParams {
    page?: number;
    limit?: number;
    search?: string;
}

export const getProducts = async (
    params: GetProductsParams = {},
): Promise<{
    products: Product[];
    meta: ProductMeta;
}> => {
    const response = await api.get<ProductApiResponse<Product[]>>(
        "/products",
        {
            params: {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                search: params.search ?? "",
            },
        },
    );

    return {
        products: response.data.data,
        meta: response.data.meta,
    };
};

export const createProduct = async (
    payload: CreateProductRequest,
): Promise<Product> => {
    const response = await api.post<{
        status: string;
        message: string;
        data: Product;
    }>("/products", payload);

    return response.data.data;
};