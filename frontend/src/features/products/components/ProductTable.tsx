import { Package } from "lucide-react";

import type { Product } from "../types/product.types";
import type { Category } from "../../categories/types/category.types";
import type { Unit } from "../../units/types/unit.types";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";

import { useAuth } from "../../auth/context/auth.context";
import { getPermissions } from "../../../lib/permissions";

interface ProductTableProps {
    products: Product[];
    categories: Category[];
    units: Unit[];

    isPending: boolean;
    isError: boolean;
    error: Error | null;

    page: number;
    limit: number;
    total: number;
    totalPages: number;

    onPageChange: (page: number) => void;
    onEdit: (product: Product) => void;
    onToggleStatus: (product: Product) => void;
    isUpdatingStatus: boolean;
}

const ProductTable = ({
    products,
    categories,
    units,
    isPending,
    isError,
    error,
    page,
    limit,
    total,
    totalPages,
    onPageChange,
    onEdit,
    onToggleStatus,
    isUpdatingStatus,
}: ProductTableProps) => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Daftar Produk
                </h2>
            </div>

            {/* LOADING / ERROR / EMPTY / DATA */}
            {isPending ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Memuat data produk...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal mengambil data produk: {error?.message}
                </div>
            ) : products.length === 0 ? (
                <div className="p-10 text-center">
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
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-3 py-4 sm:px-5">No.</th>
                                <th className="px-3 py-4 sm:px-5">Produk</th>
                                <th className="px-3 py-4 sm:px-5">SKU</th>
                                <th className="px-3 py-4 sm:px-5">Kategori</th>
                                <th className="px-3 py-4 sm:px-5">Unit</th>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Minimum Stock
                                </th>
                                <th className="px-3 py-4 sm:px-5">Status</th>

                                {canManageMasterData && (
                                    <th className="px-3 py-4 text-right sm:px-5">
                                        Aksi
                                    </th>
                                )}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {products.map((product, index) => {
                                const isActive =
                                    product.status.toLowerCase() === "active";

                                const category = categories.find(
                                    (item) => item.id === product.category_id,
                                );

                                const unit = units.find(
                                    (item) => item.id === product.unit_id,
                                );

                                return (
                                    <tr
                                        key={product.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {product.name}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {product.description || "-"}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 font-medium text-slate-700 sm:px-5">
                                            {product.sku}
                                        </td>

                                        <td className="px-3 py-4 text-slate-600 sm:px-5">
                                            {category?.name ??
                                                `Kategori #${product.category_id}`}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {unit
                                                ? `${unit.name} (${unit.symbol})`
                                                : `Unit #${product.unit_id}`}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {product.min_stock}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <StatusBadge isActive={isActive} />
                                        </td>

                                        {canManageMasterData && (
                                            <td className="px-3 py-4 sm:px-5">
                                                <div className="flex justify-end">
                                                    <ActionButtons
                                                        onEdit={() => onEdit(product)}
                                                        onToggleStatus={() =>
                                                            onToggleStatus(product)
                                                        }
                                                        isActive={isActive}
                                                        isPending={isUpdatingStatus}
                                                    />
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!isPending && !isError && products.length > 0 && (
                <div className="border-t border-slate-200">
                    <div className="px-4 pt-4 sm:px-5">
                        <p className="text-sm text-slate-500">
                            Menampilkan {products.length} dari {total} produk
                        </p>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={Math.max(totalPages, 1)}
                        onPageChange={onPageChange}
                    />
                </div>
            )}
        </div>
    );
};

export default ProductTable;