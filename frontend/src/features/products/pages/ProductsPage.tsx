import { useState } from "react";
import { Plus } from "lucide-react";

import type { Product } from "../types/product.types";

import { useProducts } from "../hooks/useProducts";
import { useCategories } from "../../categories/hooks/useCategories";
import { useUnits } from "../../units/hooks/useUnits";
import { useUpdateProductStatus } from "../hooks/useUpdateProductStatus";

import { getPermissions } from "../../../lib/permissions";

import { useToast } from "../../../shared/hooks/useToast";

import SearchInput from "../../../shared/components/SearchInput";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";

import ProductTable from "../components/ProductTable";
import ProductFormModal from "../components/ProductFormModal";
import { useAuth } from "../../auth/context/useAuth";

const ProductsPage = () => {
    // Authentication & Permissions
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const { showToast } = useToast();

    // Search & Pagination State
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const limit = 10;

    // Product Modal State
    const [selectedProduct, setSelectedProduct] =
        useState<Product | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    // Confirmation Dialog State
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

    const [pendingProduct, setPendingProduct] = useState<{
        id: number;
        name: string;
        isActive: boolean;
    } | null>(null);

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

    // Fetch Categories
    const { data: categoriesResponse } = useCategories({
        page: 1,
        limit: 100,
        search: "",
    });

    const categories = categoriesResponse?.data ?? [];

    // Fetch Units
    const { data: unitsResponse } = useUnits({
        page: 1,
        limit: 100,
    });

    const units = unitsResponse?.data ?? [];

    // Update Product Status Mutation
    const updateStatusMutation = useUpdateProductStatus();

    // Product Data
    const products = data?.products ?? [];
    const total = data?.pagination.total ?? 0;
    const totalPages = data?.pagination.total_pages ?? 0;

    // Open Add Product Modal
    const handleAdd = () => {
        setSelectedProduct(null);
        setIsModalOpen(true);
    };

    // Open Edit Product Modal
    const handleEdit = (product: Product) => {
        setSelectedProduct(product);
        setIsModalOpen(true);
    };

    // Close Product Modal
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedProduct(null);
    };

    // Open Confirmation Dialog
    const handleToggleStatus = (product: Product) => {
        setPendingProduct({
            id: product.id,
            name: product.name,
            isActive: product.status.toLowerCase() === "active",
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

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Product Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola data produk yang terdaftar di StockFlow.
                    </p>
                </div>

                {canManageMasterData && (
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah Produk
                    </button>
                )}
            </div>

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
            <ProductTable
                products={products}
                categories={categories}
                units={units}
                isPending={isPending}
                isError={isError}
                error={error ?? null}
                page={page}
                limit={limit}
                total={total}
                totalPages={totalPages}
                onPageChange={setPage}
                onEdit={handleEdit}
                onToggleStatus={handleToggleStatus}
                isUpdatingStatus={updateStatusMutation.isPending}
            />

            {/* Product Form Modal */}
            {isModalOpen && (
                <ProductFormModal
                    key={selectedProduct?.id ?? "new"}
                    product={selectedProduct}
                    onCancelEdit={handleCloseModal}
                />
            )}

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
        </div>
    );
};

export default ProductsPage;
