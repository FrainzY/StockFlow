import { X, Package } from "lucide-react";

import { useInventoryByProductId } from "../hooks/useInventory";

interface InventoryDetailModalProps {
    productId: number;
    onClose: () => void;
}

const InventoryDetailModal = ({
    productId,
    onClose,
}: InventoryDetailModalProps) => {
    const { data, isLoading, isError } =
        useInventoryByProductId(productId);

    const inventories = data?.data ?? [];

    const totalStock = inventories.reduce(
        (total, inventory) =>
            total + Number(inventory.quantity),
        0,
    );

    const firstInventory = inventories[0];

    const isLowStock = (
        quantity: string,
        minStock: string,
    ) => Number(quantity) <= Number(minStock);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-modal-title"
        >
            <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]">

                {/* Modal Header */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="inventory-modal-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            Detail Inventory
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Distribusi stok produk di setiap warehouse.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                        aria-label="Tutup modal"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {isLoading ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Memuat detail inventory...
                        </div>
                    ) : isError ? (
                        <div className="py-10 text-center text-sm text-red-500">
                            Gagal mengambil detail inventory.
                            Silakan coba lagi.
                        </div>
                    ) : inventories.length === 0 ? (
                        <div className="py-10 text-center">
                            <Package
                                size={36}
                                className="mx-auto mb-3 text-slate-300"
                                aria-hidden="true"
                            />

                            <p className="font-medium text-slate-700">
                                Belum ada distribusi stok
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                                Produk ini belum memiliki stok di warehouse mana pun.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Product Information */}
                            <div className="rounded-lg bg-slate-50 p-4">
                                <p className="text-xs font-medium uppercase text-slate-500">
                                    Informasi Produk
                                </p>

                                <h3 className="mt-2 break-words font-semibold text-slate-800">
                                    {firstInventory.product_name}
                                </h3>

                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-500">
                                    <span className="break-all">
                                        SKU: {firstInventory.product_sku}
                                    </span>

                                    <span>
                                        Kategori: {firstInventory.category_name}
                                    </span>

                                    <span>
                                        Satuan: {firstInventory.unit_name}
                                    </span>
                                </div>
                            </div>

                            {/* Total Stock */}
                            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                                <p className="text-sm text-blue-600">
                                    Total Stok di Seluruh Warehouse
                                </p>

                                <p className="mt-1 text-2xl font-bold text-blue-700">
                                    {totalStock.toLocaleString("id-ID")}{" "}
                                    {firstInventory.unit_symbol}
                                </p>
                            </div>

                            {/* Stock Distribution */}
                            <div>
                                <h3 className="mb-3 font-semibold text-slate-800">
                                    Distribusi Stok
                                </h3>

                                <div className="space-y-3">
                                    {inventories.map((inventory) => {
                                        const lowStock = isLowStock(
                                            inventory.quantity,
                                            inventory.min_stock,
                                        );

                                        return (
                                            <div
                                                key={inventory.id}
                                                className="rounded-lg border border-slate-200 p-3 sm:p-4"
                                            >
                                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                    <div className="min-w-0">
                                                        <p className="break-words font-medium text-slate-800">
                                                            {inventory.warehouse_name}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {inventory.warehouse_code}
                                                        </p>
                                                    </div>

                                                    <div className="sm:shrink-0 sm:text-right">
                                                        <p className="text-lg font-semibold text-slate-800">
                                                            {Number(inventory.quantity).toLocaleString("id-ID")}{" "}
                                                            {inventory.unit_symbol}
                                                        </p>

                                                        <span
                                                            className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                                                                lowStock
                                                                    ? "bg-red-100 text-red-700"
                                                                    : "bg-green-100 text-green-700"
                                                            }`}
                                                        >
                                                            {lowStock
                                                                ? "Low Stock"
                                                                : "Normal"}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="mt-3 border-t border-slate-100 pt-3">
                                                    <p className="text-xs text-slate-500">
                                                        Minimum stok:{" "}
                                                        {Number(inventory.min_stock).toLocaleString("id-ID")}{" "}
                                                        {inventory.unit_symbol}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="flex shrink-0 justify-end border-t border-slate-200 px-4 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InventoryDetailModal;
