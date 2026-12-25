import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { useWarehouses } from "../hooks/useWarehouses";
import { useWarehouseMutations } from "../hooks/useWarehouseMutations";

import WarehouseFormModal from "../components/WarehouseFormModal";
import WarehouseTable from "../components/WarehouseTable";

import type { Warehouse } from "../types/warehouse.types";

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

    const [pendingWarehouse, setPendingWarehouse] = useState<{
        id: number;
        name: string;
        isActive: boolean;
    } | null>(null);

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [selectedWarehouse, setSelectedWarehouse] =
        useState<Warehouse | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    const limit = 10;

    const {
        data,
        isLoading,
        isError,
    } = useWarehouses({
        page,
        limit,
        search: debouncedSearch,
    });

    const { updateWarehouseStatus } = useWarehouseMutations();

    // Debounce pencarian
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

    // Create warehouse
    const handleAdd = () => {
        if (!canManageMasterData) return;

        setSelectedWarehouse(null);
        setIsModalOpen(true);
    };

    // Edit warehouse
    const handleEdit = (warehouse: Warehouse) => {
        if (!canManageMasterData) return;

        setSelectedWarehouse(warehouse);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedWarehouse(null);
    };

    // Toggle warehouse status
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
            <WarehouseTable
                warehouses={warehouses}
                isLoading={isLoading}
                isError={isError}
                canManageMasterData={canManageMasterData}
                isPending={updateWarehouseStatus.isPending}
                page={page}
                limit={limit}
                total={meta?.total ?? 0}
                totalPages={totalPages}
                onEdit={handleEdit}
                onToggleStatus={handleToggleStatus}
                onPageChange={setPage}
            />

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
