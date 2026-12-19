import { useState } from "react";

import {
    Package,
    Search,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { useProducts } from "../hooks/useProducts";
import type { Product } from "../types/product.types";
import { useUpdateProductStatus } from "../hooks/useUpdateProductStatus";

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
            <div className="mb-4 flex items-center gap-3">
                <div className="relative w-full max-w-sm">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                        type="text"
                        placeholder="Search products..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                    />
                </div>
            </div>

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
                                    colSpan={6}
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
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    product.status.toLowerCase() === "active"
                                                    ? "bg-green-50 text-green-600"
                                                    : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                            {product.status}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(product)}
                                                className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-100"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleToggleStatus(
                                                        product.id,
                                                        product.status.toLowerCase() === "active",
                                                    )
                                                }
                                                disabled={updateStatusMutation.isPending}
                                                className={`rounded-lg px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                                                    product.status.toLowerCase() === "active"
                                                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                                                        : "bg-green-50 text-green-600 hover:bg-green-100"
                                                }`}
                                            >
                                                {product.status.toLowerCase() === "active"
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
                <p className="text-xs text-slate-500">
                    Page {page} of {Math.max(totalPages, 1)}
                </p>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((current) => current - 1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>

                    <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage((current) => current + 1)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductTable;