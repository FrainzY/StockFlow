import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { useCategories } from "../hooks/useCategories";
import { useUpdateCategoryStatus } from "../hooks/useCategoryMutations";

import type { Category } from "../types/category.types";

import CategoryFormModal from "../components/CategoryFormModal";
import CategoryTable from "../components/CategoryTable";

import SearchInput from "../../../shared/components/SearchInput";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";

import { useToast } from "../../../shared/hooks/useToast";
import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/useAuth";

const CategoriesPage = () => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const { showToast } = useToast();

    // STATE
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

    const [pendingCategory, setPendingCategory] = useState<{
        id: number;
        isActive: boolean;
    } | null>(null);

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);

    const [selectedCategory, setSelectedCategory] =
        useState<Category | null>(null);

    const limit = 10;

    // MUTATION
    const updateCategoryStatusMutation = useUpdateCategoryStatus();

    const handleToggleStatus = (
        categoryId: number,
        isActive: boolean,
    ) => {
        if (!canManageMasterData) return;

        setPendingCategory({
            id: categoryId,
            isActive,
        });

        setIsConfirmOpen(true);
    };

    const handleCloseConfirm = () => {
        if (updateCategoryStatusMutation.isPending) return;

        setIsConfirmOpen(false);
        setPendingCategory(null);
    };

    const handleConfirmStatusChange = async () => {
        if (!canManageMasterData || !pendingCategory) return;

        const action = pendingCategory.isActive
            ? "dinonaktifkan"
            : "diaktifkan";

        try {
            await updateCategoryStatusMutation.mutateAsync({
                id: pendingCategory.id,
                payload: {
                    is_active: !pendingCategory.isActive,
                },
            });

            showToast(
                `Category berhasil ${action}.`,
                "success",
            );

            setIsConfirmOpen(false);
            setPendingCategory(null);
        } catch (error) {
            console.error("Gagal mengubah status category:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            showToast(
                responseError.response?.data?.message ??
                    "Gagal mengubah status category.",
                "error",
            );
        }
    };

    // DEBOUNCE SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // FETCH DATA
    const {
        data,
        isLoading,
        isError,
        error,
    } = useCategories({
        page,
        limit,
        search: debouncedSearch,
    });

    const categories = data?.data ?? [];
    const total = data?.pagination.total ?? 0;
    const totalPages = data?.pagination.total_pages ?? 0;

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Category Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola kategori produk StockFlow.
                    </p>
                </div>

                {canManageMasterData && (
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah Category
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari kategori..."
                />
            </div>

            {/* Category Table */}
            <CategoryTable
                categories={categories}
                isLoading={isLoading}
                isError={isError}
                error={error}
                canManageMasterData={canManageMasterData}
                isPending={updateCategoryStatusMutation.isPending}
                page={page}
                limit={limit}
                total={total}
                totalPages={totalPages}
                onEdit={setSelectedCategory}
                onToggleStatus={handleToggleStatus}
                onPageChange={setPage}
            />

            {/* Confirm Dialog */}
            <ConfirmDialog
                isOpen={isConfirmOpen}
                title="Konfirmasi Perubahan Status"
                message={
                    pendingCategory
                        ? `Apakah Anda yakin ingin ${
                              pendingCategory.isActive
                                  ? "menonaktifkan"
                                  : "mengaktifkan"
                          } kategori ini?`
                        : ""
                }
                confirmText={
                    pendingCategory?.isActive
                        ? "Ya, Nonaktifkan"
                        : "Ya, Aktifkan"
                }
                isLoading={updateCategoryStatusMutation.isPending}
                onConfirm={handleConfirmStatusChange}
                onCancel={handleCloseConfirm}
            />

            {/* Add Category Modal */}
            {canManageMasterData && isModalOpen && (
                <CategoryFormModal
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {/* Edit Category Modal */}
            {canManageMasterData && selectedCategory && (
                <CategoryFormModal
                    category={selectedCategory}
                    onClose={() => setSelectedCategory(null)}
                />
            )}
        </div>
    );
};

export default CategoriesPage;
