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

        console.log("isActive", isActive);

        updateStatusMutation.mutate({
            id: productId,
            payload: {
                is_active: !isActive,
            },
        });
    };

    const totalPages = Math.ceil(
        (data?.meta.total ?? 0) / limit
    );

    if (isPending) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">
                    Memuat data produk...
                </p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-600">
                    Gagal mengambil data produk: {error.message}
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <SearchInput
                    value={search}
                    onChange={(value) => {
                        setSearch(value);
                        setPage(1);
                    }}
                    placeholder="Cari produk..."
                />
            </div>

            {/* Product Table */}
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
                        {data.products.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-5 py-8 text-center text-slate-500"
                                >
                                    Belum ada produk terdaftar.
                                </td>
                            </tr>
                        ) : (
                            data.products.map((product) => (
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
                                            isActive={product.status.toLowerCase() === "active"}
                                        />
                                    </td>

                                    <td className="px-5 py-4">
                                        <ActionButtons
                                            onEdit={() => onEdit(product)}
                                            onToggleStatus={() =>
                                                handleToggleStatus(
                                                    product.id,
                                                    product.status.toLowerCase() === "active",
                                                )
                                            }
                                            isActive={product.status.toLowerCase() === "active"}
                                            isPending={updateStatusMutation.isPending}
                                        />
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="border-t border-slate-200">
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