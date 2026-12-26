import { Plus } from "lucide-react";
import { useState } from "react";

import { useUnits } from "../hooks/useUnits";
import { useUpdateUnitStatus } from "../hooks/useUnitMutations";

import type { Unit } from "../types/unit.types";

import UnitFormModal from "../components/UnitFormModal";
import UnitTable from "../components/UnitTable";

import { useToast } from "../../../shared/hooks/useToast";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";

import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/useAuth";

const UnitsPage = () => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const { showToast } = useToast();

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

    const [pendingUnit, setPendingUnit] = useState<{
        id: number;
        isActive: boolean;
    } | null>(null);

    const [page, setPage] = useState(1);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);

    const limit = 10;

    const {
        data,
        isLoading,
        isError,
    } = useUnits({
        page,
        limit,
    });

    const updateUnitStatusMutation = useUpdateUnitStatus();

    const units = data?.data ?? [];
    const total = data?.pagination.total ?? 0;
    const totalPages = data?.pagination.total_pages ?? 0;

    const handleToggleStatus = (
        unitId: number,
        isActive: boolean,
    ) => {
        if (!canManageMasterData) return;

        setPendingUnit({
            id: unitId,
            isActive,
        });

        setIsConfirmOpen(true);
    };

    const handleCloseConfirm = () => {
        if (updateUnitStatusMutation.isPending) return;

        setIsConfirmOpen(false);
        setPendingUnit(null);
    };

    const handleConfirmStatusChange = async () => {
        if (!canManageMasterData || !pendingUnit) return;

        const action = pendingUnit.isActive
            ? "dinonaktifkan"
            : "diaktifkan";

        try {
            await updateUnitStatusMutation.mutateAsync({
                id: pendingUnit.id,
                payload: {
                    is_active: !pendingUnit.isActive,
                },
            });

            showToast(
                `Unit berhasil ${action}.`,
                "success",
            );

            setIsConfirmOpen(false);
            setPendingUnit(null);
        } catch (error) {
            console.error("Gagal mengubah status unit:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            showToast(
                responseError.response?.data?.message ??
                    "Gagal mengubah status unit.",
                "error",
            );
        }
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Unit Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola satuan pengukuran produk di StockFlow.
                    </p>
                </div>

                {canManageMasterData && (
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah Unit
                    </button>
                )}
            </div>

            {/* Unit Table */}
            <UnitTable
                units={units}
                isLoading={isLoading}
                isError={isError}
                canManageMasterData={canManageMasterData}
                isPending={updateUnitStatusMutation.isPending}
                page={page}
                limit={limit}
                total={total}
                totalPages={totalPages}
                onEdit={setSelectedUnit}
                onToggleStatus={handleToggleStatus}
                onPageChange={setPage}
            />

            {/* Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isConfirmOpen}
                title="Konfirmasi Perubahan Status"
                message={
                    pendingUnit
                        ? `Apakah Anda yakin ingin ${
                            pendingUnit.isActive
                                ? "menonaktifkan"
                                : "mengaktifkan"
                        } unit ini?`
                        : ""
                }
                confirmText={
                    pendingUnit?.isActive
                        ? "Ya, Nonaktifkan"
                        : "Ya, Aktifkan"
                }
                isLoading={updateUnitStatusMutation.isPending}
                onConfirm={handleConfirmStatusChange}
                onCancel={handleCloseConfirm}
            />

            {/* Create Unit Modal */}
            {canManageMasterData && isModalOpen && (
                <UnitFormModal
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {/* Edit Unit Modal */}
            {canManageMasterData && selectedUnit && (
                <UnitFormModal
                    unit={selectedUnit}
                    onClose={() => setSelectedUnit(null)}
                />
            )}
        </div>
    );
};

export default UnitsPage;
