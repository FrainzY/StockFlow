import { Warehouse as WarehouseIcon } from "lucide-react";

import type { Warehouse } from "../types/warehouse.types";

import ActionButtons from "../../../shared/components/ActionButtons";
import StatusBadge from "../../../shared/components/StatusBadge";
import Pagination from "../../../shared/components/Pagination";

interface WarehouseTableProps {
    warehouses: Warehouse[];
    isLoading: boolean;
    isError: boolean;
    canManageMasterData: boolean;
    isPending: boolean;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onEdit: (warehouse: Warehouse) => void;
    onToggleStatus: (
        warehouseId: number,
        warehouseName: string,
        isActive: boolean,
    ) => void;
    onPageChange: (page: number) => void;
}

const WarehouseTable = ({
    warehouses,
    isLoading,
    isError,
    canManageMasterData,
    isPending,
    page,
    limit,
    total,
    totalPages,
    onEdit,
    onToggleStatus,
    onPageChange,
}: WarehouseTableProps) => {
    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Daftar Warehouse
                </h2>
            </div>

            {/* LOADING / ERROR / EMPTY / DATA */}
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
                                <th className="px-3 py-4 sm:px-5">
                                    Nama Warehouse
                                </th>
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
                                            <StatusBadge
                                                isActive={isActive}
                                            />
                                        </td>

                                        {canManageMasterData && (
                                            <td className="px-3 py-4 sm:px-5">
                                                <div className="flex justify-end">
                                                    <ActionButtons
                                                        onEdit={() =>
                                                            onEdit(warehouse)
                                                        }
                                                        onToggleStatus={() =>
                                                            onToggleStatus(
                                                                warehouse.id,
                                                                warehouse.name,
                                                                isActive,
                                                            )
                                                        }
                                                        isActive={isActive}
                                                        isPending={isPending}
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
                            Menampilkan {warehouses.length} dari {total} warehouse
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

export default WarehouseTable;
