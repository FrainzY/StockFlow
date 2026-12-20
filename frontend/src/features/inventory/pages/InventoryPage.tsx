import { useEffect, useState } from "react";
import {
    Package,
    Eye,
    AlertTriangle,
} from "lucide-react";

import {
    useInventories,
    useInventoryByWarehouseId,
} from "../hooks/useInventory";

import InventoryDetailModal from "../components/InventoryDetailModal";

import type { Inventory } from "../types/inventory.types";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";

const InventoryPage = () => {
    const [page, setPage] = useState(1);
    const limit = 10;

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [selectedProductId, setSelectedProductId] =
        useState<number | null>(null);

    const [selectedWarehouseId, setSelectedWarehouseId] =
        useState<number | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useInventories({
        page,
        limit,
        search: debouncedSearch,
    });

    const {
        data: warehouseData,
        isLoading: isWarehouseLoading,
        isError: isWarehouseError,
    } = useInventoryByWarehouseId(selectedWarehouseId ?? 0);

    const inventories = data?.data ?? [];
    const meta = data?.meta;

    const totalPages = meta
        ? Math.ceil(meta.total / meta.limit)
        : 1;

    const handleViewProduct = (productId: number) => {
        setSelectedProductId(productId);
    };

    const handleCloseProductModal = () => {
        setSelectedProductId(null);
    };

    const handleViewWarehouse = (warehouseId: number) => {
        setSelectedWarehouseId(warehouseId);
    };

    const handleCloseWarehouseModal = () => {
        setSelectedWarehouseId(null);
    };

    const totalStock = inventories.reduce(
        (total, inventory) =>
            total + Number(inventory.quantity),
        0,
    );

    const lowStockCount = inventories.filter(
        (inventory) =>
            Number(inventory.quantity) <= Number(inventory.min_stock),
    ).length;

    const isLowStock = (inventory: Inventory) =>
        Number(inventory.quantity) <= Number(inventory.min_stock);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-800">
                    Inventory Management
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Pantau persediaan produk di seluruh warehouse.
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">
                                Total Stok (Halaman Ini)
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-slate-800">
                                {totalStock.toLocaleString("id-ID")}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                            <Package size={22} aria-hidden="true" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">
                                Low Stock (Halaman Ini)
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-red-600">
                                {lowStockCount}
                            </h2>
                        </div>

                        <div className="rounded-lg bg-red-50 p-3 text-red-600">
                            <AlertTriangle size={22} aria-hidden="true" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari produk atau warehouse..."
                />
            </div>

            {/* Inventory Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Inventory
                    </h2>

                    {isFetching && !isLoading && (
                        <span
                            className="text-xs text-blue-600"
                            role="status"
                        >
                            Memperbarui data...
                        </span>
                    )}
                </div>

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
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-6 py-4">No.</th>
                                    <th className="px-6 py-4">Produk</th>
                                    <th className="px-6 py-4">Kategori</th>
                                    <th className="px-6 py-4">Warehouse</th>
                                    <th className="px-6 py-4">Stok</th>
                                    <th className="px-6 py-4">Min. Stok</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Aksi</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {inventories.map((inventory, index) => {
                                    const lowStock = isLowStock(inventory);

                                    return (
                                        <tr
                                            key={inventory.id}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-6 py-4 text-slate-500">
                                                {(page - 1) * limit + index + 1}
                                            </td>

                                            <td className="px-6 py-4">
                                                <p className="font-medium text-slate-800">
                                                    {inventory.product_name}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {inventory.product_sku}
                                                </p>
                                            </td>

                                            <td className="px-6 py-4 text-slate-600">
                                                {inventory.category_name}
                                            </td>

                                            <td className="px-6 py-4">
                                                <p className="font-medium text-slate-700">
                                                    {inventory.warehouse_name}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {inventory.warehouse_code}
                                                </p>
                                            </td>

                                            <td className="px-6 py-4 font-semibold text-slate-800">
                                                {Number(inventory.quantity).toLocaleString("id-ID")}{" "}
                                                {inventory.unit_symbol}
                                            </td>

                                            <td className="px-6 py-4 text-slate-600">
                                                {Number(inventory.min_stock).toLocaleString("id-ID")}{" "}
                                                {inventory.unit_symbol}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                        lowStock
                                                            ? "bg-red-100 text-red-700"
                                                            : "bg-green-100 text-green-700"
                                                    }`}
                                                >
                                                    {lowStock
                                                        ? "Low Stock"
                                                        : "Normal"}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewProduct(
                                                                inventory.product_id,
                                                            )
                                                        }
                                                        title="Lihat distribusi stok produk"
                                                        aria-label={`Lihat distribusi stok ${inventory.product_name}`}
                                                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        <Eye
                                                            size={17}
                                                            aria-hidden="true"
                                                        />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewWarehouse(
                                                                inventory.warehouse_id,
                                                            )
                                                        }
                                                        title="Lihat inventory warehouse"
                                                        aria-label={`Lihat inventory ${inventory.warehouse_name}`}
                                                        className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                                                    >
                                                        <Package
                                                            size={17}
                                                            aria-hidden="true"
                                                        />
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
                        <div className="px-6 pt-4">
                            <p className="text-sm text-slate-500">
                                Menampilkan {inventories.length} dari{" "}
                                {meta?.total ?? 0} inventory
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

            {/* Product Detail Modal */}
            {selectedProductId !== null && (
                <InventoryDetailModal
                    productId={selectedProductId}
                    onClose={handleCloseProductModal}
                />
            )}

            {/* Warehouse Detail Modal */}
            {selectedWarehouseId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-2xl rounded-xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                            <h2 className="text-lg font-semibold text-slate-800">
                                Detail Inventory Warehouse
                            </h2>

                            <button
                                type="button"
                                onClick={handleCloseWarehouseModal}
                                aria-label="Tutup detail inventory warehouse"
                                className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
                            >
                                Tutup
                            </button>
                        </div>

                        <div className="max-h-[65vh] overflow-y-auto p-6">
                            {isWarehouseLoading ? (
                                <p className="py-8 text-center text-sm text-slate-500">
                                    Memuat inventory warehouse...
                                </p>
                            ) : isWarehouseError ? (
                                <p className="py-8 text-center text-sm text-red-500">
                                    Gagal mengambil inventory warehouse.
                                </p>
                            ) : warehouseData?.data?.length ? (
                                <div className="space-y-3">
                                    {warehouseData.data.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div>
                                                <p className="font-medium text-slate-800">
                                                    {item.product_name}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {item.product_sku}
                                                </p>
                                            </div>

                                            <p className="font-semibold text-slate-700">
                                                {Number(item.quantity).toLocaleString("id-ID")}{" "}
                                                {item.unit_symbol}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="py-8 text-center text-sm text-slate-500">
                                    Tidak ada inventory di warehouse ini.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InventoryPage;
