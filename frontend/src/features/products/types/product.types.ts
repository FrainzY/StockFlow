export type ProductStatus = "active" | "inactive";

export interface Product {
    id: number;
    sku: string;
    name: string;
    description: string;
    category_id: number;
    unit_id: number;
    min_stock: string;
    status: ProductStatus;
}

export interface ProductsParams {
    page?: number;
    limit?: number;
    search?: string;
}

export interface ProductPagination {
    limit: number;
    page: number;
    total: number;
    total_pages: number;
}

export interface ProductApiResponse<T> {
    data: T;
    pagination: ProductPagination;
    status: string;
}

export interface CreateProductRequest {
    sku: string;
    name: string;
    description: string;
    category_id: number;
    unit_id: number;
    min_stock: number;
}

export interface UpdateProductRequest {
    sku: string;
    name: string;
    description: string;
    category_id: number;
    unit_id: number;
    min_stock: number;
}

export interface UpdateProductStatusRequest {
    is_active: boolean;
}