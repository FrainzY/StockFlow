import { useEffect, useState } from "react";
import {
    Package,
    AlertTriangle,
} from "lucide-react";

import {
    useInventories,
    useInventoryByWarehouseId,
} from "../hooks/useInventory";

import InventoryDetailModal from "../components/InventoryDetailModal";
import InventoryTable from "../components/InventoryTable";
import WarehouseInventoryModal from "../components/WarehouseInventoryModal";

import SearchInput from "../../../shared/components/SearchInput";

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

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                    Inventory Management
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Pantau persediaan produk di seluruh warehouse.
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm text-slate-500">
                                Total Stok (Halaman Ini)
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-slate-800">
                                {totalStock.toLocaleString("id-ID")}
                            </h2>
                        </div>

                        <div className="shrink-0 rounded-lg bg-blue-50 p-3 text-blue-600">
                            <Package size={22} aria-hidden="true" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-sm text-slate-500">
                                Low Stock (Halaman Ini)
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-red-600">
                                {lowStockCount}
                            </h2>
                        </div>

                        <div className="shrink-0 rounded-lg bg-red-50 p-3 text-red-600">
                            <AlertTriangle size={22} aria-hidden="true" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari produk atau warehouse..."
                />
            </div>

            {/* Inventory Table */}
            <InventoryTable
                inventories={inventories}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                page={page}
                limit={limit}
                total={meta?.total ?? 0}
                totalPages={totalPages}
                onViewProduct={handleViewProduct}
                onViewWarehouse={handleViewWarehouse}
                onPageChange={setPage}
            />

            {/* Product Detail Modal */}
            {selectedProductId !== null && (
                <InventoryDetailModal
                    productId={selectedProductId}
                    onClose={handleCloseProductModal}
                />
            )}

            {/* Warehouse Detail Modal */}
            {selectedWarehouseId !== null && (
                <WarehouseInventoryModal
                    items={warehouseData?.data ?? []}
                    isLoading={isWarehouseLoading}
                    isError={isWarehouseError}
                    onClose={handleCloseWarehouseModal}
                />
            )}
        </div>
    );
};

export default InventoryPage;
