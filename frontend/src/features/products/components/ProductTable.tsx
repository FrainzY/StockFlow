import { useState } from "react";
import { Package } from "lucide-react";

import { useProducts } from "../hooks/useProducts";
import { useCategories } from "../hooks/useCategories";
import { useUnits } from "../hooks/useUnits";
import { useUpdateProductStatus } from "../hooks/useUpdateProductStatus";

import type { Product } from "../types/product.types";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";
import SearchInput from "../../../shared/components/SearchInput";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";

import { useToast } from "../../../shared/hooks/useToast";
import { useAuth } from "../../auth/context/auth.context";
import { getPermissions } from "../../../lib/permissions";

interface ProductTableProps {
    onEdit: (product: Product) => void;
}

const ProductTable = ({ onEdit }: ProductTableProps) => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const { showToast } = useToast();

    // Confirmation Dialog State
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

    const [pendingProduct, setPendingProduct] = useState<{
        id: number;
        name: string;
        isActive: boolean;
    } | null>(null);

    // Search & Pagination State
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const limit = 10;

    // Fetch Products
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

    // Fetch Categories & Units
    const { data: categoriesResponse } = useCategories();
    const categories = categoriesResponse?.data ?? [];
    const { data: units = [] } = useUnits();

    // Update Product Status Mutation
    const updateStatusMutation = useUpdateProductStatus();

    // Open Confirmation Dialog
    const handleToggleStatus = (
        productId: number,
        productName: string,
        isActive: boolean,
    ) => {
        setPendingProduct({
            id: productId,
            name: productName,
            isActive,
        });

        setIsConfirmOpen(true);
    };

    // Close Confirmation Dialog
    const handleCloseConfirm = () => {
        if (updateStatusMutation.isPending) return;

        setIsConfirmOpen(false);
        setPendingProduct(null);
    };

    // Confirm Status Change
    const handleConfirmStatusChange = async () => {
        if (!pendingProduct) return;

        const action = pendingProduct.isActive
            ? "dinonaktifkan"
            : "diaktifkan";

        try {
            await updateStatusMutation.mutateAsync({
                id: pendingProduct.id,
                payload: {
                    is_active: !pendingProduct.isActive,
                },
            });

            showToast(
                `Produk ${pendingProduct.name} berhasil ${action}.`,
                "success",
            );

            setIsConfirmOpen(false);
            setPendingProduct(null);
        } catch (error) {
            console.error("Gagal mengubah status produk:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            const message =
                responseError.response?.data?.message ??
                "Gagal mengubah status produk. Silakan coba lagi.";

            showToast(message, "error");
        }
    };

    // Product Data
    const products = data?.products ?? [];
    const total = data?.meta.total ?? 0;

    const totalPages = Math.ceil(total / limit);

    return (
        <>
            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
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
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {/* Table Header */}
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Produk
                    </h2>
                </div>

                {/* Loading */}
                {isPending ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Memuat data produk...
                    </div>
                ) : isError ? (
                    /* Error */
                    <div className="p-10 text-center text-sm text-red-500">
                        Gagal mengambil data produk: {error?.message}
                    </div>
                ) : products.length === 0 ? (
                    /* Empty State */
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
                    /* Responsive Table */
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-3 py-4 sm:px-5">
                                        No.
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Produk
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        SKU
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Kategori
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Unit
                                    </th>

                                    <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                        Minimum Stock
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Status
                                    </th>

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
                                                                handleToggleStatus(
                                                                    product.id,
                                                                    product.name,
                                                                    isActive,
                                                                )
                                                            }
                                                            isActive={isActive}
                                                            isPending={
                                                                updateStatusMutation.isPending
                                                            }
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
                                Menampilkan {products.length} dari {total} products
                            </p>
                        </div>

                        <Pagination
                            currentPage={page}
                            totalPages={Math.max(totalPages, 1)}
                            onPageChange={setPage}
                        />
                    </div>
                )}
            </div>

            {/* Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isConfirmOpen}
                title="Konfirmasi Perubahan Status"
                message={
                    pendingProduct
                        ? `Apakah Anda yakin ingin ${
                            pendingProduct.isActive
                                ? "menonaktifkan"
                                : "mengaktifkan"
                        } produk ${pendingProduct.name}?`
                        : ""
                }
                confirmText={
                    pendingProduct?.isActive
                        ? "Ya, Nonaktifkan"
                        : "Ya, Aktifkan"
                }
                isLoading={updateStatusMutation.isPending}
                onConfirm={handleConfirmStatusChange}
                onCancel={handleCloseConfirm}
            />
        </>
    );
};

export default ProductTable;
