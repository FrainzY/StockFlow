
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

const UnitsPage = () => {
    const [page, setPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);

    const limit = 10;

    const {
        data,
        isLoading,
        isError,
        error,
    } = useUnits({
        page,
        limit,
    });

    const updateUnitStatusMutation = useUpdateUnitStatus();

    const handleToggleStatus = (
        unitId: number,
        isActive: boolean,
    ) => {
        const action = isActive ? "menonaktifkan" : "mengaktifkan";

        const confirmed = window.confirm(
            `Apakah Anda yakin ingin ${action} unit ini?`,
        );

        if (!confirmed) return;

        updateUnitStatusMutation.mutate({
            id: unitId,
            payload: {
                is_active: !isActive,
            },
        });
    };

    const units = data?.data ?? [];
    const total = data?.meta.total ?? 0;
    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Unit Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola satuan pengukuran produk di StockFlow.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} />
                    Tambah Unit
                </button>
            </div>

            {/* Unit Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-6 py-4">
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
                        Gagal mengambil data unit: {error.message}
                    </div>
                ) : units.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Belum ada data unit.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-6 py-4">No.</th>
                                    <th className="px-6 py-4">Unit Name</th>
                                    <th className="px-6 py-4">Symbol</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {units.map((unit, index) => (
                                    <tr
                                        key={unit.id}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="px-6 py-4 text-slate-500">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-6 py-4 font-medium text-slate-800">
                                            {unit.name}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {unit.symbol}
                                        </td>

                                        <td className="px-6 py-4">
                                            <StatusBadge
                                                isActive={unit.is_active}
                                            />
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex justify-end">
                                                <ActionButtons
                                                    onEdit={() => setSelectedUnit(unit)}
                                                    onToggleStatus={() =>
                                                        handleToggleStatus(
                                                            unit.id,
                                                            unit.is_active,
                                                        )
                                                    }
                                                    isActive={unit.is_active}
                                                    isPending={updateUnitStatusMutation.isPending}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!isLoading && !isError && units.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-6 pt-4">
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

            {/* Create Unit Modal */}
            {isModalOpen && (
                <UnitFormModal
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            {/* Edit Unit Modal */}
            {selectedUnit && (
                <UnitFormModal
                    unit={selectedUnit}
                    onClose={() => setSelectedUnit(null)}
                />
            )}
        </div>
    );
};

export default UnitsPage;
