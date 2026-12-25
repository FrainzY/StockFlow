import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useProducts } from "../../products/hooks/useProducts";
import { useWarehouses } from "../../warehouses/hooks/useWarehouses";
import { useInventoryByWarehouseId } from "../../inventory/hooks/useInventory";

import { useCreateStockOut } from "../hooks/useStockOutMutations";

import type {
    CreateStockOutItem,
} from "../types/stock-out.types";

import { useToast } from "../../../shared/hooks/useToast";

interface StockOutFormModalProps {
    onClose: () => void;
}

const StockOutFormModal = ({
    onClose,
}: StockOutFormModalProps) => {
    const [warehouseId, setWarehouseId] = useState("");
    const [reason, setReason] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState<CreateStockOutItem[]>([
        {
            product_id: 0,
            quantity: "",
        },
    ]);

    const { showToast } = useToast();

    // ============================================
    // FETCH DATA
    // ============================================

    const {
        data: productData,
        isLoading: isLoadingProducts,
        isError: isProductsError,
    } = useProducts({
        page: 1,
        limit: 100,
    });

    const {
        data: warehouseData,
        isLoading: isLoadingWarehouses,
        isError: isWarehousesError,
    } = useWarehouses({
        page: 1,
        limit: 100,
    });

    const {
        data: inventoryData,
        isLoading: isLoadingInventory,
        isError: isInventoryError,
    } = useInventoryByWarehouseId(
        Number(warehouseId),
    );

    const createMutation = useCreateStockOut();

    const isPending = createMutation.isPending;

    // ============================================
    // FILTER DATA
    // ============================================

    const products = (productData?.products ?? []).filter(
        (product) => product.status.toLowerCase() === "active",
    );

    const warehouses = (warehouseData?.data ?? []).filter(
        (warehouse) => warehouse.status.toLowerCase() === "active",
    );

    const inventories = inventoryData?.data ?? [];

    // Hanya produk yang mempunyai stok tersedia.
    const availableProducts = products.filter((product) => {
        const inventory = inventories.find(
            (item) => item.product_id === product.id,
        );

        return inventory && Number(inventory.quantity) > 0;
    });

    // ============================================
    // GET AVAILABLE STOCK
    // ============================================

    const getAvailableStock = (productId: number) => {
        const inventory = inventories.find(
            (item) => item.product_id === productId,
        );

        return inventory ? Number(inventory.quantity) : 0;
    };

    // ============================================
    // ITEM HANDLERS
    // ============================================

    const handleWarehouseChange = (value: string) => {
        setWarehouseId(value);

        // Reset barang ketika gudang sumber berubah.
        setItems([
            {
                product_id: 0,
                quantity: "",
            },
        ]);
    };

    const handleAddItem = () => {
        if (!warehouseId || isLoadingInventory || isInventoryError) {
            return;
        }

        setItems((prev) => [
            ...prev,
            {
                product_id: 0,
                quantity: "",
            },
        ]);
    };

    const handleRemoveItem = (index: number) => {
        setItems((prev) =>
            prev.filter((_, i) => i !== index),
        );
    };

    const handleItemChange = (
        index: number,
        field: keyof CreateStockOutItem,
        value: string,
    ) => {
        setItems((prev) =>
            prev.map((item, i) =>
                i === index
                    ? {
                        ...item,
                        [field]:
                            field === "product_id"
                                ? Number(value)
                                : value,
                    }
                    : item,
            ),
        );
    };

    // ============================================
    // SUBMIT HANDLER
    // ============================================

    const handleSubmit = () => {
        if (isPending) {
            return;
        }

        if (isLoadingProducts || isLoadingWarehouses || isLoadingInventory) {
            showToast(
                "Tunggu sampai data selesai dimuat.",
                "warning",
            );
            return;
        }

        if (isProductsError || isWarehousesError || isInventoryError) {
            showToast(
                "Gagal mengambil data yang diperlukan. Silakan coba lagi.",
                "error",
            );
            return;
        }

        if (!warehouseId) {
            showToast(
                "Silakan pilih gudang sumber.",
                "warning",
            );
            return;
        }

        if (items.length === 0) {
            showToast(
                "Minimal harus ada satu barang.",
                "warning",
            );
            return;
        }

        const hasInvalidItem = items.some(
            (item) =>
                item.product_id <= 0 ||
                !String(item.quantity).trim() ||
                !Number.isFinite(Number(item.quantity)) ||
                Number(item.quantity) <= 0,
        );

        if (hasInvalidItem) {
            showToast(
                "Pastikan semua produk dan quantity sudah diisi dengan benar.",
                "warning",
            );
            return;
        }

        // Validasi produk duplikat.
        const hasDuplicateProduct =
            new Set(items.map((item) => item.product_id)).size !== items.length;

        if (hasDuplicateProduct) {
            showToast(
                "Produk yang sama tidak boleh ditambahkan lebih dari satu kali.",
                "warning",
            );
            return;
        }

        // Validasi quantity, presisi desimal, dan stok tersedia.
        const hasInvalidQuantity = items.some((item) => {
            const quantityString = String(item.quantity).trim();
            const quantity = Number(quantityString);
            const availableStock = getAvailableStock(item.product_id);

            const validDecimalFormat = /^\d+(\.\d{1,2})?$/.test(
                quantityString,
            );

            return (
                !validDecimalFormat ||
                !Number.isFinite(quantity) ||
                quantity <= 0 ||
                quantity > 9999999999999.99 ||
                quantity > availableStock
            );
        });

        if (hasInvalidQuantity) {
            showToast(
                "Quantity tidak valid atau melebihi stok yang tersedia.",
                "warning",
            );
            return;
        }

        // Pastikan produk yang dikirim memang tersedia di warehouse.
        const hasUnavailableProduct = items.some((item) => {
            const isAvailable = availableProducts.some(
                (product) => product.id === item.product_id,
            );

            return !isAvailable;
        });

        if (hasUnavailableProduct) {
            showToast(
                "Terdapat produk yang tidak tersedia di gudang sumber.",
                "warning",
            );
            return;
        }

        createMutation.mutate(
            {
                source_warehouse_id: Number(warehouseId),
                reason: reason.trim(),
                notes: notes.trim(),
                items,
            },
            {
                onSuccess: () => {
                    showToast(
                        "Transaksi Stock Out berhasil dibuat.",
                        "success",
                    );

                    onClose();
                },
                onError: (error) => {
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
                        message || "Gagal membuat transaksi Stock Out.",
                        "error",
                    );
                },
            },
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-out-form-title"
                aria-describedby="stock-out-form-description"
                aria-busy={isPending}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-out-form-title"
                            className="text-lg font-semibold text-gray-800"
                        >
                            Buat Stock Out
                        </h2>

                        <p
                            id="stock-out-form-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Tambahkan transaksi barang keluar.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        aria-label="Tutup form Stock Out"
                        className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* FORM CONTENT */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-6">

                    {/* WAREHOUSE */}
                    <div>
                        <label
                            htmlFor="stock-out-warehouse"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Gudang Sumber
                        </label>

                        {isWarehousesError ? (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                Gagal mengambil data warehouse.
                            </p>
                        ) : (
                            <>
                                <select
                                    id="stock-out-warehouse"
                                    value={warehouseId}
                                    onChange={(e) =>
                                        handleWarehouseChange(e.target.value)
                                    }
                                    disabled={
                                        isLoadingWarehouses ||
                                        isPending
                                    }
                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                                >
                                    <option value="">
                                        {isLoadingWarehouses
                                            ? "Memuat gudang..."
                                            : "Pilih gudang"}
                                    </option>

                                    {warehouses.map((warehouse) => (
                                        <option
                                            key={warehouse.id}
                                            value={warehouse.id}
                                        >
                                            {warehouse.code} - {warehouse.name}
                                        </option>
                                    ))}
                                </select>

                                {!isLoadingWarehouses && warehouses.length === 0 && (
                                    <p className="mt-2 text-xs text-gray-500">
                                        Tidak ada warehouse aktif.
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {/* ITEMS */}
                    <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-gray-800">
                                Daftar Barang
                            </h3>

                            <button
                                type="button"
                                onClick={handleAddItem}
                                disabled={
                                    !warehouseId ||
                                    isLoadingInventory ||
                                    isInventoryError ||
                                    isPending
                                }
                                className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Plus size={16} aria-hidden="true" />
                                Tambah Barang
                            </button>
                        </div>

                        {!warehouseId ? (
                            <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
                                Pilih gudang sumber terlebih dahulu.
                            </p>
                        ) : isInventoryError ? (
                            <p className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-600">
                                Gagal mengambil data stok warehouse.
                            </p>
                        ) : isProductsError ? (
                            <p className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-600">
                                Gagal mengambil data produk.
                            </p>
                        ) : isLoadingInventory || isLoadingProducts ? (
                            <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
                                Memuat data stok...
                            </p>
                        ) : availableProducts.length === 0 ? (
                            <p className="rounded-lg bg-yellow-50 p-4 text-center text-sm text-yellow-700">
                                Tidak ada produk dengan stok tersedia di gudang ini.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {items.map((item, index) => {
                                    const availableStock = getAvailableStock(
                                        item.product_id,
                                    );

                                    return (
                                        <div
                                            key={index}
                                            className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:p-4"
                                        >
                                            {/* PRODUCT */}
                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`stock-out-product-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Produk
                                                </label>

                                                <select
                                                    id={`stock-out-product-${index}`}
                                                    value={item.product_id || ""}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "product_id",
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={isPending}
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                                                >
                                                    <option value="">
                                                        Pilih produk
                                                    </option>

                                                    {availableProducts.map((product) => {
                                                        const alreadySelected = items.some(
                                                            (selected, selectedIndex) =>
                                                                selectedIndex !== index &&
                                                                selected.product_id === product.id,
                                                        );

                                                        return (
                                                            <option
                                                                key={product.id}
                                                                value={product.id}
                                                                disabled={alreadySelected}
                                                            >
                                                                {product.sku} - {product.name}
                                                            </option>
                                                        );
                                                    })}
                                                </select>

                                                {item.product_id > 0 && (
                                                    <p className="mt-2 text-xs text-gray-500">
                                                        Stok tersedia:{" "}
                                                        <span className="font-semibold text-green-600">
                                                            {availableStock.toLocaleString(
                                                                "id-ID",
                                                                {
                                                                    maximumFractionDigits: 2,
                                                                },
                                                            )}
                                                        </span>
                                                    </p>
                                                )}
                                            </div>

                                            {/* QUANTITY */}
                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`stock-out-quantity-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Quantity Keluar
                                                </label>

                                                <input
                                                    id={`stock-out-quantity-${index}`}
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    max={availableStock || undefined}
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "quantity",
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={isPending}
                                                    placeholder="0.00"
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                                                />

                                                {Number(item.quantity) > availableStock &&
                                                    item.product_id > 0 && (
                                                        <p className="mt-1 text-xs text-red-500">
                                                            Melebihi stok tersedia.
                                                        </p>
                                                    )}
                                            </div>

                                            {/* REMOVE ITEM */}
                                            <div className="flex items-end sm:justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveItem(index)
                                                    }
                                                    disabled={
                                                        items.length === 1 ||
                                                        isPending
                                                    }
                                                    aria-label={`Hapus barang nomor ${index + 1}`}
                                                    title="Hapus barang"
                                                    className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                >
                                                    <Trash2 size={18} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* REASON */}
                    <div>
                        <label
                            htmlFor="stock-out-reason"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Alasan
                        </label>

                        <input
                            id="stock-out-reason"
                            type="text"
                            value={reason}
                            onChange={(e) =>
                                setReason(e.target.value)
                            }
                            disabled={isPending}
                            placeholder="Contoh: Pengeluaran barang"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                        />
                    </div>

                    {/* NOTES */}
                    <div>
                        <label
                            htmlFor="stock-out-notes"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Catatan
                        </label>

                        <textarea
                            id="stock-out-notes"
                            value={notes}
                            onChange={(e) =>
                                setNotes(e.target.value)
                            }
                            disabled={isPending}
                            rows={3}
                            placeholder="Catatan tambahan (opsional)"
                            className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                        />
                    </div>
                </div>

                {/* FOOTER */}
                <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-gray-200 px-4 py-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        Batal
                    </button>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={
                            isPending ||
                            isLoadingProducts ||
                            isLoadingWarehouses ||
                            isLoadingInventory ||
                            !warehouseId
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {isPending
                            ? "Menyimpan..."
                            : "Simpan Stock Out"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockOutFormModal;
