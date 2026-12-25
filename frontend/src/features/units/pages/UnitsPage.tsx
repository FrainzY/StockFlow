import { Plus } from "lucide-react";
import { useState } from "react";

import { useUnits } from "../hooks/useUnits";
import {
    useUpdateUnitStatus,
} from "../hooks/useUnitMutations";

import type { Unit } from "../types/unit.types";
import UnitFormModal from "../components/UnitFormModal";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";
import { useToast } from "../../../shared/hooks/useToast";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { useAuth } from "../../auth/context/auth.context";
import { getPermissions } from "../../../lib/permissions";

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

    const units = data?.data ?? [];
    const total = data?.meta.total ?? 0;
    const totalPages = Math.ceil(total / limit);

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
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Unit
                    </h2>
                </div>

                {isLoading ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Memuat data unit...
                    </div>
                ) : isError ? (
                    <div className="p-10 text-center text-sm text-red-500">
                        Gagal mengambil data unit. Silakan coba lagi.
                    </div>
                ) : units.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="font-medium text-slate-700">
                            Belum ada data unit
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Tambahkan unit pengukuran untuk mulai mengelola satuan produk.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-3 py-4 sm:px-5">
                                        No.
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Nama Unit
                                    </th>

                                    <th className="px-3 py-4 sm:px-5">
                                        Simbol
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
                                {units.map((unit, index) => (
                                    <tr
                                        key={unit.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-3 py-4 font-medium text-slate-800 sm:px-5">
                                            {unit.name}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {unit.symbol}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <StatusBadge
                                                isActive={unit.is_active}
                                            />
                                        </td>

                                        {canManageMasterData && (
                                            <td className="px-3 py-4 sm:px-5">
                                                <div className="flex justify-end">
                                                    <ActionButtons
                                                        onEdit={() =>
                                                            setSelectedUnit(unit)
                                                        }
                                                        onToggleStatus={() =>
                                                            handleToggleStatus(
                                                                unit.id,
                                                                unit.is_active,
                                                            )
                                                        }
                                                        isActive={unit.is_active}
                                                        isPending={
                                                            updateUnitStatusMutation.isPending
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
                {!isLoading && !isError && units.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
                            <p className="text-sm text-slate-500">
                                Menampilkan {units.length} dari {total} unit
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