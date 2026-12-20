import { Plus, Package } from "lucide-react";
import { useEffect, useState } from "react";

import { useCategories } from "../hooks/useCategories";
import { useUpdateCategoryStatus } from "../hooks/useCategoryMutations";
import type { Category } from "../types/category.types";
import CategoryFormModal from "../components/CategoryFormModal";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";
import SearchInput from "../../../shared/components/SearchInput";
import { useToast } from "../../../shared/hooks/useToast";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";

const CategoriesPage = () => {
    const { showToast } = useToast();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [pendingCategory, setPendingCategory] = useState<{
        id: number;
        isActive: boolean;
    } | null>(null);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

    const updateCategoryStatusMutation = useUpdateCategoryStatus();

    const handleToggleStatus = (
        categoryId: number,
        isActive: boolean,
    ) => {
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
        if (!pendingCategory) return;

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

    // Debounce pencarian agar API tidak dipanggil setiap kali mengetik.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const limit = 10;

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
    const total = data?.meta.total ?? 0;
    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6 p-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Category Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola kategori produk StockFlow.
                    </p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} />
                    Tambah Category
                </button>
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari kategori..."
                />
            </div>

            {/* Category Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                            <tr>
                                <th className="px-6 py-4">No.</th>
                                <th className="px-6 py-4">Category Name</th>
                                <th className="px-6 py-4">Description</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-6 py-10 text-center text-slate-500"
                                    >
                                        Loading categories...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-6 py-10 text-center text-red-600"
                                    >
                                        Failed to load categories: {error.message}
                                    </td>
                                </tr>
                            ) : categories.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-10 text-center">
                                        <Package
                                            size={36}
                                            className="mx-auto mb-3 text-slate-300"
                                        />

                                        <p className="font-medium text-slate-700">
                                            Category tidak ditemukan
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Coba gunakan kata kunci pencarian lain.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                categories.map((category, index) => (
                                    <tr key={category.id}>
                                        <td className="px-6 py-4 text-slate-500">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-6 py-4 font-medium text-slate-800">
                                            {category.name}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {category.description || "-"}
                                        </td>

                                        <td className="px-6 py-4">
                                            <StatusBadge
                                                isActive={category.is_active}
                                            />
                                        </td>

                                        <td className="px-6 py-4">
                                            <ActionButtons
                                                onEdit={() =>
                                                    setSelectedCategory(category)
                                                }
                                                onToggleStatus={() =>
                                                    handleToggleStatus(
                                                        category.id,
                                                        category.is_active,
                                                    )
                                                }
                                                isActive={category.is_active}
                                                isPending={
                                                    updateCategoryStatusMutation.isPending
                                                }
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="border-t border-slate-200">
                    <div className="px-6 pt-4">
                        <p className="text-sm text-slate-500">
                            Total: {total} categories
                        </p>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={Math.max(totalPages, 1)}
                        onPageChange={setPage}
                    />
                </div>
            </div>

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
            {isModalOpen && (
                <CategoryFormModal
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {/* Edit Category Modal */}
            {selectedCategory && (
                <CategoryFormModal
                    category={selectedCategory}
                    onClose={() => setSelectedCategory(null)}
                />
            )}
        </div>
    );
};

export default CategoriesPage;
