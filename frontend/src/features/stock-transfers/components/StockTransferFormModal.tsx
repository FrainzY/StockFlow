import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useProducts } from "../../products/hooks/useProducts";
import { useWarehouses } from "../../warehouses/hooks/useWarehouses";
import { useInventoryByWarehouseId } from "../../inventory/hooks/useInventory";

import { useCreateStockTransfer } from "../hooks/useStockTransferMutations";

import type {
    CreateStockTransferItem,
} from "../types/stock-transfer.types";

import { useToast } from "../../../shared/hooks/useToast";

interface StockTransferFormModalProps {
    onClose: () => void;
}

const MAX_QUANTITY = 9999999999999.99;

const StockTransferFormModal = ({
    onClose,
}: StockTransferFormModalProps) => {
    const [sourceWarehouseId, setSourceWarehouseId] = useState("");
    const [destinationWarehouseId, setDestinationWarehouseId] = useState("");

    const [reason, setReason] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState<CreateStockTransferItem[]>([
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
        Number(sourceWarehouseId),
    );

    const createMutation = useCreateStockTransfer();

    const isPending = createMutation.isPending;

    const isLoadingData =
        isLoadingProducts ||
        isLoadingWarehouses ||
        (Boolean(sourceWarehouseId) && isLoadingInventory);

    const hasFetchError =
        isProductsError ||
        isWarehousesError ||
        (Boolean(sourceWarehouseId) && isInventoryError);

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

    // Hanya produk yang mempunyai stok tersedia
    // di warehouse asal.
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
    // WAREHOUSE HANDLERS
    // ============================================

    const handleSourceWarehouseChange = (value: string) => {
        setSourceWarehouseId(value);

        if (value === destinationWarehouseId) {
            setDestinationWarehouseId("");
        }

        // Stok dan produk harus disesuaikan
        // dengan warehouse asal yang baru.
        setItems([
            {
                product_id: 0,
                quantity: "",
            },
        ]);
    };

    const handleDestinationWarehouseChange = (value: string) => {
        setDestinationWarehouseId(value);
    };

    // ============================================
    // ITEM HANDLERS
    // ============================================

    const handleAddItem = () => {
        if (
            isPending ||
            !sourceWarehouseId ||
            isLoadingInventory ||
            isInventoryError ||
            availableProducts.length === 0
        ) {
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
        if (isPending) return;

        setItems((prev) =>
            prev.filter((_, i) => i !== index),
        );
    };

    const handleItemChange = (
        index: number,
        field: keyof CreateStockTransferItem,
        value: string,
    ) => {
        if (isPending) return;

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
        if (isPending) return;

        if (
            isLoadingData ||
            hasFetchError
        ) {
            showToast(
                "Pastikan seluruh data berhasil dimuat sebelum menyimpan transaksi.",
                "warning",
            );
            return;
        }

        if (!sourceWarehouseId) {
            showToast("Silakan pilih warehouse asal.", "warning");
            return;
        }

        if (!destinationWarehouseId) {
            showToast("Silakan pilih warehouse tujuan.", "warning");
            return;
        }

        if (sourceWarehouseId === destinationWarehouseId) {
            showToast(
                "Warehouse asal dan tujuan tidak boleh sama.",
                "warning",
            );
            return;
        }

        const sourceWarehouseExists = warehouses.some(
            (warehouse) =>
                String(warehouse.id) === sourceWarehouseId,
        );

        const destinationWarehouseExists = warehouses.some(
            (warehouse) =>
                String(warehouse.id) === destinationWarehouseId,
        );

        if (
            !sourceWarehouseExists ||
            !destinationWarehouseExists
        ) {
            showToast(
                "Warehouse yang dipilih tidak valid atau tidak aktif.",
                "warning",
            );
            return;
        }

        if (!reason.trim()) {
            showToast("Alasan transfer wajib diisi.", "warning");
            return;
        }

        if (items.length === 0) {
            showToast("Minimal harus ada satu barang.", "warning");
            return;
        }

        // Validasi produk dan quantity.
        const hasInvalidItem = items.some((item) => {
            const quantity = String(item.quantity).trim();

            return (
                item.product_id <= 0 ||
                !quantity ||
                !/^\d+(\.\d{1,2})?$/.test(quantity) ||
                !Number.isFinite(Number(quantity)) ||
                Number(quantity) <= 0
            );
        });

        if (hasInvalidItem) {
            showToast(
                "Pastikan semua produk dan quantity sudah diisi dengan benar. Quantity maksimal 2 angka desimal.",
                "warning",
            );
            return;
        }

        // Validasi produk duplikat.
        const hasDuplicateProduct =
            new Set(items.map((item) => item.product_id)).size !==
            items.length;

        if (hasDuplicateProduct) {
            showToast(
                "Produk yang sama tidak boleh ditambahkan lebih dari satu kali.",
                "warning",
            );
            return;
        }

        // Pastikan produk masih aktif.
        const hasInactiveProduct = items.some(
            (item) =>
                !products.some(
                    (product) => product.id === item.product_id,
                ),
        );

        if (hasInactiveProduct) {
            showToast(
                "Terdapat produk yang tidak valid atau tidak aktif.",
                "warning",
            );
            return;
        }

        // Validasi batas database dan ketersediaan stok.
        const hasInvalidQuantity = items.some((item) => {
            const quantity = Number(item.quantity);
            const availableStock = getAvailableStock(item.product_id);

            return (
                quantity > MAX_QUANTITY ||
                quantity > availableStock
            );
        });

        if (hasInvalidQuantity) {
            showToast(
                "Quantity tidak valid atau melebihi stok warehouse asal.",
                "warning",
            );
            return;
        }

        createMutation.mutate(
            {
                source_warehouse_id: Number(sourceWarehouseId),
                destination_warehouse_id: Number(destinationWarehouseId),
                reason: reason.trim(),
                notes: notes.trim(),
                items: items.map((item) => ({
                    ...item,
                    quantity: String(item.quantity).trim(),
                })),
            },
            {
                onSuccess: () => {
                    showToast(
                        "Transaksi Stock Transfer berhasil dibuat.",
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
                        message || "Gagal membuat transaksi Stock Transfer.",
                        "error",
                    );
                },
            },
        );
    };

    // ============================================
    // RENDER
    // ============================================

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            onClick={() => {
                if (!isPending) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-transfer-form-title"
                aria-describedby="stock-transfer-form-description"
                aria-busy={isPending}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
                onClick={(event) => event.stopPropagation()}
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-transfer-form-title"
                            className="text-base font-semibold text-gray-800 sm:text-lg"
                        >
                            Buat Stock Transfer
                        </h2>

                        <p
                            id="stock-transfer-form-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Pindahkan stok dari satu warehouse ke warehouse lainnya.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        aria-label="Tutup form stock transfer"
                        className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* FORM CONTENT */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-6">
                    {hasFetchError && (
                        <p
                            role="alert"
                            className="rounded-lg bg-red-50 p-4 text-sm text-red-600"
                        >
                            Gagal mengambil data produk, warehouse, atau stok.
                            Silakan coba buka kembali form ini.
                        </p>
                    )}

                    {/* WAREHOUSE */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* SOURCE WAREHOUSE */}
                        <div className="min-w-0">
                            <label
                                htmlFor="source-warehouse"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Warehouse Asal
                            </label>

                            <select
                                id="source-warehouse"
                                value={sourceWarehouseId}
                                onChange={(e) =>
                                    handleSourceWarehouseChange(e.target.value)
                                }
                                disabled={
                                    isLoadingWarehouses ||
                                    isWarehousesError ||
                                    isPending
                                }
                                className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                            >
                                <option value="">
                                    {isLoadingWarehouses
                                        ? "Memuat warehouse..."
                                        : "Pilih warehouse asal"}
                                </option>

                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                        disabled={
                                            String(warehouse.id) === destinationWarehouseId
                                        }
                                    >
                                        {warehouse.code} - {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* DESTINATION WAREHOUSE */}
                        <div className="min-w-0">
                            <label
                                htmlFor="destination-warehouse"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Warehouse Tujuan
                            </label>

                            <select
                                id="destination-warehouse"
                                value={destinationWarehouseId}
                                onChange={(e) =>
                                    handleDestinationWarehouseChange(e.target.value)
                                }
                                disabled={
                                    isLoadingWarehouses ||
                                    isWarehousesError ||
                                    isPending
                                }
                                className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                            >
                                <option value="">
                                    {isLoadingWarehouses
                                        ? "Memuat warehouse..."
                                        : "Pilih warehouse tujuan"}
                                </option>

                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                        disabled={
                                            String(warehouse.id) === sourceWarehouseId
                                        }
                                    >
                                        {warehouse.code} - {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* TRANSFER INFO */}
                    {sourceWarehouseId && destinationWarehouseId && (
                        <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                            Stok akan dipindahkan dari warehouse asal ke warehouse tujuan.
                            Jumlah stok asal akan berkurang dan stok tujuan akan bertambah
                            dengan jumlah yang sama.
                        </div>
                    )}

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
                                    isPending ||
                                    !sourceWarehouseId ||
                                    isLoadingInventory ||
                                    isInventoryError ||
                                    isLoadingProducts ||
                                    isProductsError ||
                                    availableProducts.length === 0
                                }
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                <Plus size={16} aria-hidden="true" />
                                Tambah Barang
                            </button>
                        </div>

                        {!sourceWarehouseId ? (
                            <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
                                Pilih warehouse asal terlebih dahulu.
                            </p>
                        ) : isLoadingInventory || isLoadingProducts ? (
                            <p
                                role="status"
                                className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500"
                            >
                                Memuat data stok...
                            </p>
                        ) : isInventoryError || isProductsError ? (
                            <p className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-600">
                                Gagal mengambil data stok atau produk.
                            </p>
                        ) : availableProducts.length === 0 ? (
                            <p className="rounded-lg bg-yellow-50 p-4 text-center text-sm text-yellow-700">
                                Tidak ada produk dengan stok tersedia di warehouse asal ini.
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
                                            className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:p-4"
                                        >
                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`transfer-product-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Produk
                                                </label>

                                                <select
                                                    id={`transfer-product-${index}`}
                                                    value={item.product_id || ""}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "product_id",
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={isPending}
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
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
                                                            {availableStock.toLocaleString("id-ID", {
                                                                maximumFractionDigits: 2,
                                                            })}
                                                        </span>
                                                    </p>
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`transfer-quantity-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Quantity Transfer
                                                </label>

                                                <input
                                                    id={`transfer-quantity-${index}`}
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
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                                                />

                                                {Number(item.quantity) > availableStock &&
                                                    item.product_id > 0 && (
                                                        <p className="mt-1 text-xs text-red-500">
                                                            Melebihi stok tersedia.
                                                        </p>
                                                    )}
                                            </div>

                                            <div className="flex items-end sm:justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveItem(index)
                                                    }
                                                    disabled={
                                                        isPending ||
                                                        items.length === 1
                                                    }
                                                    title="Hapus barang"
                                                    aria-label={`Hapus produk pada baris ${index + 1}`}
                                                    className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                >
                                                    <Trash2
                                                        size={18}
                                                        aria-hidden="true"
                                                    />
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
                            htmlFor="transfer-reason"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Alasan
                        </label>

                        <input
                            id="transfer-reason"
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            disabled={isPending}
                            placeholder="Contoh: Pemindahan stok antar warehouse"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                        />
                    </div>

                    {/* NOTES */}
                    <div>
                        <label
                            htmlFor="transfer-notes"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Catatan
                        </label>

                        <textarea
                            id="transfer-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            disabled={isPending}
                            rows={3}
                            placeholder="Catatan tambahan (opsional)"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                        />
                    </div>
                </div>

                {/* FOOTER */}
                <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-gray-200 px-4 py-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        Batal
                    </button>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={
                            isPending ||
                            isLoadingData ||
                            hasFetchError ||
                            !sourceWarehouseId ||
                            !destinationWarehouseId
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {isPending
                            ? "Menyimpan..."
                            : "Simpan Stock Transfer"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockTransferFormModal;
