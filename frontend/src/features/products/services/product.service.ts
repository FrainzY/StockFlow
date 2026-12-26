import api from "../../../lib/api";

import type {
    Product,
    ProductApiResponse,
    ProductPagination,
    CreateProductRequest,
    UpdateProductRequest,
    UpdateProductStatusRequest,
    ProductsParams,
} from "../types/product.types";

export const getProducts = async (
    params: ProductsParams = {},
): Promise<{
    products: Product[];
    pagination: ProductPagination;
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
        pagination: response.data.pagination,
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

export const updateProduct = async (
    id: number,
    payload: UpdateProductRequest,
): Promise<Product> => {
    const response = await api.put<{
        status: string;
        message: string;
        data: Product;
    }>(`/products/${id}`, payload);

    return response.data.data;
};

export const updateProductStatus = async (
    id: number,
    payload: UpdateProductStatusRequest,
): Promise<Product> => {
    const response = await api.patch<{
        status: string;
        message: string;
        data: Product;
    }>(`/products/${id}/status`, payload);

    return response.data.data;
};