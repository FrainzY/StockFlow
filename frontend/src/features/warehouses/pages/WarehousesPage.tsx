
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

const WarehousesPage = () => {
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
        setSelectedWarehouse(null);
        setIsModalOpen(true);
    };

    const handleEdit = (warehouse: Warehouse) => {
        setSelectedWarehouse(warehouse);
        setIsModalOpen(true);
    };

    const handleToggleStatus = async (
        warehouseId: number,
        warehouseName: string,
        isActive: boolean,
    ) => {
        const action = isActive
            ? "menonaktifkan"
            : "mengaktifkan";

        const confirmed = window.confirm(
            `Apakah kamu yakin ingin ${action} warehouse ${warehouseName}?`,
        );

        if (!confirmed) return;

        console.log("isActive", isActive);

        try {
            await updateWarehouseStatus.mutateAsync({
                id: warehouseId,
                data: {
                    is_active: !isActive,
                },
            });
        } catch (error) {
            console.error("Gagal mengubah status warehouse:", error);
            alert("Gagal mengubah status warehouse.");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Warehouse Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Kelola data gudang penyimpanan StockFlow.
                    </p>
                </div>

                <button
                    onClick={handleAdd}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} />
                    Tambah Warehouse
                </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari kode, nama, atau lokasi warehouse..."
                />
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-6 py-4">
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
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-6 py-4">No.</th>
                                    <th className="px-6 py-4">Kode</th>
                                    <th className="px-6 py-4">Nama Warehouse</th>
                                    <th className="px-6 py-4">Lokasi</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {warehouses.map((warehouse, index) => (
                                    <tr
                                        key={warehouse.id}
                                        className="hover:bg-slate-50"
                                    >
                                        <td className="px-6 py-4 text-slate-500">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-6 py-4 font-medium text-slate-700">
                                            {warehouse.code}
                                        </td>

                                        <td className="px-6 py-4 font-medium text-slate-800">
                                            {warehouse.name}
                                        </td>

                                        <td className="px-6 py-4 text-slate-600">
                                            {warehouse.location || "-"}
                                        </td>

                                        <td className="px-6 py-4">
                                            <StatusBadge isActive={warehouse.status.toLowerCase() === "active"} />
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="flex justify-end">
                                                <ActionButtons
                                                    onEdit={() => handleEdit(warehouse)}
                                                    onToggleStatus={() =>
                                                        handleToggleStatus(
                                                            warehouse.id,
                                                            warehouse.name,
                                                            warehouse.status.toLowerCase() === "active",
                                                        )
                                                    }
                                                    isActive={warehouse.status.toLowerCase() === "active"}
                                                    isPending={updateWarehouseStatus.isPending}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!isLoading && !isError && warehouses.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-6 pt-4">
                            <p className="text-sm text-slate-500">
                                Menampilkan {warehouses.length} dari {meta?.total ?? 0} warehouse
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

            {isModalOpen && (
                <WarehouseFormModal
                    warehouse={selectedWarehouse}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </div>
    );
};

export default WarehousesPage;
