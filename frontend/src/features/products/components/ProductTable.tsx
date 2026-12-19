
import { useState } from "react";

import { Package } from "lucide-react";

import { useProducts } from "../hooks/useProducts";
import type { Product } from "../types/product.types";
import { useUpdateProductStatus } from "../hooks/useUpdateProductStatus";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";
import SearchInput from "../../../shared/components/SearchInput";

interface ProductTableProps {
    onEdit: (product: Product) => void;
}

const ProductTable = ({ onEdit }: ProductTableProps) => {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const limit = 10;

    const {
        data,
        isPending,
        isError,
        error,
    } = useProducts({
        page,
        limit,
        search,
    });

    const updateStatusMutation = useUpdateProductStatus();

    const handleToggleStatus = (
        productId: number,
        isActive: boolean,
    ) => {
        const action = isActive ? "menonaktifkan" : "mengaktifkan";

        const confirmed = window.confirm(
            `Apakah Anda yakin ingin ${action} produk ini?`,
        );

        if (!confirmed) return;

        updateStatusMutation.mutate({
            id: productId,
            payload: {
                is_active: !isActive,
            },
        });
    };

    const products = data?.products ?? [];
    const total = data?.meta.total ?? 0;

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* Search */}
            <div className="border-b border-slate-200 p-4">
                <SearchInput
                    value={search}
                    onChange={(value) => {
                        setSearch(value);
                        setPage(1);
                    }}
                    placeholder="Cari produk..."
                />
            </div>

            {/* Product Table Header */}
            <div className="flex items-center gap-2 border-b border-slate-200 p-5">
                <Package size={20} className="text-blue-600" />

                <div>
                    <h2 className="font-semibold text-slate-900">
                        Product List
                    </h2>

                    <p className="text-xs text-slate-500">
                        Manage products registered in StockFlow.
                    </p>
                </div>
            </div>

            {/* Product Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-5 py-3 font-medium">Product</th>
                            <th className="px-5 py-3 font-medium">SKU</th>
                            <th className="px-5 py-3 font-medium">Category ID</th>
                            <th className="px-5 py-3 font-medium">Unit ID</th>
                            <th className="px-5 py-3 font-medium">Minimum Stock</th>
                            <th className="px-5 py-3 font-medium">Status</th>
                            <th className="px-5 py-3 font-medium">Action</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                        {isPending ? (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-5 py-8 text-center text-slate-500"
                                >
                                    Memuat data produk...
                                </td>
                            </tr>
                        ) : isError ? (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-5 py-8 text-center text-red-600"
                                >
                                    Gagal mengambil data produk: {error.message}
                                </td>
                            </tr>
                        ) : products.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="p-10 text-center">
                                    <Package
                                        size={36}
                                        className="mx-auto mb-3 text-slate-300"
                                    />

                                    <p className="font-medium text-slate-700">
                                        Produk tidak ditemukan
                                    </p>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Coba gunakan kata kunci pencarian lain.
                                    </p>
                                </td>
                            </tr>
                        ) : (
                            products.map((product) => {
                                const isActive =
                                    product.status.toLowerCase() === "active";

                                return (
                                    <tr key={product.id}>
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-slate-800">
                                                {product.name}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {product.description || "-"}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {product.sku}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {product.category_id}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {product.unit_id}
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {product.min_stock}
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                isActive={isActive}
                                            />
                                        </td>

                                        <td className="px-5 py-4">
                                            <ActionButtons
                                                onEdit={() => onEdit(product)}
                                                onToggleStatus={() =>
                                                    handleToggleStatus(
                                                        product.id,
                                                        isActive,
                                                    )
                                                }
                                                isActive={isActive}
                                                isPending={
                                                    updateStatusMutation.isPending
                                                }
                                            />
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="border-t border-slate-200">
                <div className="px-5 pt-4">
                    <p className="text-sm text-slate-500">
                        Total: {total} products
                    </p>
                </div>

                <Pagination
                    currentPage={page}
                    totalPages={Math.max(totalPages, 1)}
                    onPageChange={setPage}
                />
            </div>
        </div>
    );
};

export default ProductTable;
