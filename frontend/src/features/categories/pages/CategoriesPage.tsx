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
import { useAuth } from "../../auth/context/auth.context";
import { getPermissions } from "../../../lib/permissions";

const CategoriesPage = () => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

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
    const [selectedCategory, setSelectedCategory] =
        useState<Category | null>(null);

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
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Kategori
                    </h2>
                </div>

                {isLoading ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Memuat data kategori...
                    </div>
                ) : isError ? (
                    <div className="p-10 text-center text-sm text-red-500">
                        Gagal mengambil data kategori: {error?.message}
                    </div>
                ) : categories.length === 0 ? (
                    <div className="p-10 text-center">
                        <Package
                            size={36}
                            className="mx-auto mb-3 text-slate-300"
                        />

                        <p className="font-medium text-slate-700">
                            Kategori tidak ditemukan
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Coba gunakan kata kunci pencarian lain.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-3 py-4 sm:px-5">
                                        No.
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Nama Kategori
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Deskripsi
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
                                {categories.map((category, index) => (
                                    <tr
                                        key={category.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-3 py-4 font-medium text-slate-800 sm:px-5">
                                            {category.name}
                                        </td>

                                        <td className="px-3 py-4 text-slate-600 sm:px-5">
                                            {category.description || "-"}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <StatusBadge
                                                isActive={category.is_active}
                                            />
                                        </td>

                                        {canManageMasterData && (
                                            <td className="px-3 py-4 sm:px-5">
                                                <div className="flex justify-end">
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
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {!isLoading && !isError && categories.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
                            <p className="text-sm text-slate-500">
                                Menampilkan {categories.length} dari {total} kategori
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