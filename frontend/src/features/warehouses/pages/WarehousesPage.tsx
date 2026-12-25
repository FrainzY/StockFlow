import { useEffect, useState } from "react";
import {
    Plus,
    Warehouse as WarehouseIcon,
} from "lucide-react";

import { useWarehouses } from "../hooks/useWarehouses";
import { useWarehouseMutations } from "../hooks/useWarehouseMutations";
import WarehouseFormModal from "../components/WarehouseFormModal";

import type { Warehouse } from "../types/warehouse.types";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";
import SearchInput from "../../../shared/components/SearchInput";
import { useToast } from "../../../shared/hooks/useToast";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/auth.context";

const WarehousesPage = () => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const { showToast } = useToast();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [pendingWarehouse, setPendingWarehouse] =
        useState<{
            id: number;
            name: string;
            isActive: boolean;
        } | null>(null);

    const [page, setPage] = useState(1);
    const [limit] = useState(10);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [selectedWarehouse, setSelectedWarehouse] =
        useState<Warehouse | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    const { data, isLoading, isError } = useWarehouses({
        page,
        limit,
        search: debouncedSearch,
    });

    const { updateWarehouseStatus } = useWarehouseMutations();

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const warehouses = data?.data ?? [];
    const meta = data?.meta;

    const totalPages = meta
        ? Math.ceil(meta.total / meta.limit)
        : 1;

    const handleAdd = () => {
        if (!canManageMasterData) return;

        setSelectedWarehouse(null);
        setIsModalOpen(true);
    };

    const handleEdit = (warehouse: Warehouse) => {
        if (!canManageMasterData) return;
        
        setSelectedWarehouse(warehouse);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedWarehouse(null);
    };

    const handleToggleStatus = (
        warehouseId: number,
        warehouseName: string,
        isActive: boolean,
    ) => {
        if (!canManageMasterData) return;

        setPendingWarehouse({
            id: warehouseId,
            name: warehouseName,
            isActive,
        });

        setIsConfirmOpen(true);
    };

    const handleCloseConfirm = () => {
        if (updateWarehouseStatus.isPending) return;

        setIsConfirmOpen(false);
        setPendingWarehouse(null);
    };

    const handleConfirmStatusChange = async () => {
        if (!canManageMasterData || !pendingWarehouse) return;

        try {
            await updateWarehouseStatus.mutateAsync({
                id: pendingWarehouse.id,
                data: {
                    is_active: !pendingWarehouse.isActive,
                },
            });

            showToast(
                `Warehouse ${pendingWarehouse.name} berhasil ${
                    pendingWarehouse.isActive
                        ? "dinonaktifkan"
                        : "diaktifkan"
                }.`,
                "success",
            );

            setIsConfirmOpen(false);
            setPendingWarehouse(null);
        } catch (error) {
            console.error("Gagal mengubah status warehouse:", error);

            const message = (
                error as {
                    response?: {
                        data?: {
                            message?: string;
                        };
                    };
                }
            ).response?.data?.message;

            showToast(
                message || "Gagal mengubah status warehouse.",
                "error",
            );
        }
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Warehouse Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola data gudang penyimpanan StockFlow.
                    </p>
                </div>

                {canManageMasterData && (
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah Warehouse
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari kode, nama, atau lokasi warehouse..."
                />
            </div>

            {/* Warehouse Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Warehouse
                    </h2>
                </div>

                {isLoading ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Memuat data warehouse...
                    </div>
                ) : isError ? (
                    <div className="p-10 text-center text-sm text-red-500">
                        Gagal mengambil data warehouse.
                    </div>
                ) : warehouses.length === 0 ? (
                    <div className="p-10 text-center">
                        <WarehouseIcon
                            size={36}
                            className="mx-auto mb-3 text-slate-300"
                        />

                        <p className="font-medium text-slate-700">
                            Warehouse tidak ditemukan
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
                                    <th className="px-3 py-4 sm:px-5">Kode</th>
                                    <th className="px-3 py-4 sm:px-5">Nama Warehouse</th>
                                    <th className="px-3 py-4 sm:px-5">Lokasi</th>
                                    <th className="px-3 py-4 sm:px-5">Status</th>

                                    {canManageMasterData && (
                                        <th className="px-3 py-4 text-right sm:px-5">
                                            Aksi
                                        </th>
                                    )}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {warehouses.map((warehouse, index) => {
                                    const isActive =
                                        warehouse.status.toLowerCase() === "active";

                                    return (
                                        <tr
                                            key={warehouse.id}
                                            className="transition hover:bg-slate-50"
                                        >
                                            <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                                {(page - 1) * limit + index + 1}
                                            </td>

                                            <td className="whitespace-nowrap px-3 py-4 font-medium text-slate-700 sm:px-5">
                                                {warehouse.code}
                                            </td>

                                            <td className="px-3 py-4 font-medium text-slate-800 sm:px-5">
                                                {warehouse.name}
                                            </td>

                                            <td className="px-3 py-4 text-slate-600 sm:px-5">
                                                {warehouse.location || "-"}
                                            </td>

                                            <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                                <StatusBadge isActive={isActive} />
                                            </td>

                                            {canManageMasterData && (
                                                <td className="px-3 py-4 sm:px-5">
                                                    <div className="flex justify-end">
                                                        <ActionButtons
                                                            onEdit={() =>
                                                                handleEdit(warehouse)
                                                            }
                                                            onToggleStatus={() =>
                                                                handleToggleStatus(
                                                                    warehouse.id,
                                                                    warehouse.name,
                                                                    isActive,
                                                                )
                                                            }
                                                            isActive={isActive}
                                                            isPending={
                                                                updateWarehouseStatus.isPending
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
                {!isLoading && !isError && warehouses.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
                            <p className="text-sm text-slate-500">
                                Menampilkan {warehouses.length} dari{" "}
                                {meta?.total ?? 0} warehouse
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

            {/* Confirm Dialog */}
            {canManageMasterData && (
                <ConfirmDialog
                    isOpen={isConfirmOpen}
                    title="Konfirmasi Perubahan Status"
                    message={
                        pendingWarehouse
                            ? `Apakah kamu yakin ingin ${
                                pendingWarehouse.isActive
                                    ? "menonaktifkan"
                                    : "mengaktifkan"
                            } warehouse ${pendingWarehouse.name}?`
                            : ""
                    }
                    confirmText={
                        pendingWarehouse?.isActive
                            ? "Ya, Nonaktifkan"
                            : "Ya, Aktifkan"
                    }
                    isLoading={updateWarehouseStatus.isPending}
                    onConfirm={handleConfirmStatusChange}
                    onCancel={handleCloseConfirm}
                />
            )}

            {/* Warehouse Form Modal */}
            {canManageMasterData && isModalOpen && (
                <WarehouseFormModal
                    warehouse={selectedWarehouse}
                    onClose={handleCloseModal}
                />
            )}
        </div>
    );
};

export default WarehousesPage;
