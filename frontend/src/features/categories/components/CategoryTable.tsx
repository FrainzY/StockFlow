import { Package } from "lucide-react";

import type { Category } from "../types/category.types";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";

interface CategoryTableProps {
    categories: Category[];
    isLoading: boolean;
    isError: boolean;
    error: Error | null;
    canManageMasterData: boolean;
    isPending: boolean;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onEdit: (category: Category) => void;
    onToggleStatus: (categoryId: number, isActive: boolean) => void;
    onPageChange: (page: number) => void;
}

const CategoryTable = ({
    categories,
    isLoading,
    isError,
    error,
    canManageMasterData,
    isPending,
    page,
    limit,
    total,
    totalPages,
    onEdit,
    onToggleStatus,
    onPageChange,
}: CategoryTableProps) => {
    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Daftar Kategori
                </h2>
            </div>

            {/* LOADING / ERROR / EMPTY / DATA */}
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
                                                        onEdit(category)
                                                    }
                                                    onToggleStatus={() =>
                                                        onToggleStatus(
                                                            category.id,
                                                            category.is_active,
                                                        )
                                                    }
                                                    isActive={category.is_active}
                                                    isPending={isPending}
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
                        onPageChange={onPageChange}
                    />
                </div>
            )}
        </div>
    );
};

export default CategoryTable;
