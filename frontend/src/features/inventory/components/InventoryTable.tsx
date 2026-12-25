import { Eye, Package } from "lucide-react";

import type { Inventory } from "../types/inventory.types";

import Pagination from "../../../shared/components/Pagination";

interface InventoryTableProps {
    inventories: Inventory[];
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onViewProduct: (productId: number) => void;
    onViewWarehouse: (warehouseId: number) => void;
    onPageChange: (page: number) => void;
}

const InventoryTable = ({
    inventories,
    isLoading,
    isFetching,
    isError,
    page,
    limit,
    total,
    totalPages,
    onViewProduct,
    onViewWarehouse,
    onPageChange,
}: InventoryTableProps) => {
    const isLowStock = (inventory: Inventory) =>
        Number(inventory.quantity) <= Number(inventory.min_stock);

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Daftar Inventory
                </h2>
            </div>

            {/* Fetching Indicator */}
            {isFetching && !isLoading && (
                <p
                    className="px-4 py-2 text-xs text-blue-600 sm:px-5"
                    role="status"
                >
                    Memperbarui data...
                </p>
            )}

            {/* LOADING / ERROR / EMPTY / DATA */}
            {isLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Memuat data inventory...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal mengambil data inventory.
                </div>
            ) : inventories.length === 0 ? (
                <div className="p-10 text-center">
                    <Package
                        size={36}
                        className="mx-auto mb-3 text-slate-300"
                        aria-hidden="true"
                    />

                    <p className="font-medium text-slate-700">
                        Inventory tidak ditemukan
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                        Coba gunakan kata kunci pencarian lain.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1000px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-3 py-4 sm:px-5">No.</th>
                                <th className="px-3 py-4 sm:px-5">Produk</th>
                                <th className="px-3 py-4 sm:px-5">Kategori</th>
                                <th className="px-3 py-4 sm:px-5">Warehouse</th>
                                <th className="px-3 py-4 sm:px-5">Stok</th>
                                <th className="px-3 py-4 sm:px-5">Min. Stok</th>
                                <th className="px-3 py-4 sm:px-5">Status</th>
                                <th className="px-3 py-4 text-right sm:px-5">
                                    Aksi
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {inventories.map((inventory, index) => {
                                const lowStock = isLowStock(inventory);

                                return (
                                    <tr
                                        key={inventory.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {inventory.product_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {inventory.product_sku}
                                            </p>
                                        </td>

                                        <td className="px-3 py-4 text-slate-600 sm:px-5">
                                            {inventory.category_name}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-700">
                                                {inventory.warehouse_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {inventory.warehouse_code}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 font-semibold text-slate-800 sm:px-5">
                                            {Number(inventory.quantity).toLocaleString("id-ID")}{" "}
                                            {inventory.unit_symbol}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {Number(inventory.min_stock).toLocaleString("id-ID")}{" "}
                                            {inventory.unit_symbol}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                    lowStock
                                                        ? "bg-red-100 text-red-700"
                                                        : "bg-green-100 text-green-700"
                                                }`}
                                            >
                                                {lowStock ? "Low Stock" : "Normal"}
                                            </span>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onViewProduct(inventory.product_id)
                                                    }
                                                    title="Lihat distribusi stok produk"
                                                    aria-label={`Lihat distribusi stok ${inventory.product_name}`}
                                                    className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                                                >
                                                    <Eye size={17} aria-hidden="true" />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onViewWarehouse(inventory.warehouse_id)
                                                    }
                                                    title="Lihat inventory warehouse"
                                                    aria-label={`Lihat inventory ${inventory.warehouse_name}`}
                                                    className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50"
                                                >
                                                    <Package size={17} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!isLoading && !isError && inventories.length > 0 && (
                <div className="border-t border-slate-200">
                    <div className="px-4 pt-4 sm:px-5">
                        <p className="text-sm text-slate-500">
                            Menampilkan {inventories.length} dari {total} inventory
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

export default InventoryTable;
