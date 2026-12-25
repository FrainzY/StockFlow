import { Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

import { useProducts } from "../../products/hooks/useProducts";
import { useWarehouses } from "../../warehouses/hooks/useWarehouses";
import { useInventoryByWarehouseId } from "../../inventory/hooks/useInventory";

import { useCreateStockAdjustment } from "../hooks/useStockAdjustmentMutations";

import type {
    CreateStockAdjustmentItem,
} from "../types/stock-adjustment.types";

import { useToast } from "../../../shared/hooks/useToast";

interface StockAdjustmentFormModalProps {
    onClose: () => void;
}

const MAX_QUANTITY = 9999999999999.99;

const INITIAL_ITEM: CreateStockAdjustmentItem = {
    product_id: 0,
    actual_quantity: "",
};

const StockAdjustmentFormModal = ({
    onClose,
}: StockAdjustmentFormModalProps) => {
    const [warehouseId, setWarehouseId] = useState("");
    const [reason, setReason] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState<CreateStockAdjustmentItem[]>([
        { ...INITIAL_ITEM },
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
    } = useInventoryByWarehouseId(Number(warehouseId));

    const createMutation = useCreateStockAdjustment();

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

    // ============================================
    // FETCH STATUS
    // ============================================

    const isLoadingData =
        isLoadingProducts ||
        isLoadingWarehouses ||
        (Boolean(warehouseId) && isLoadingInventory);

    const hasFetchError =
        isProductsError ||
        isWarehousesError ||
        (Boolean(warehouseId) && isInventoryError);

    // ============================================
    // GET CURRENT SYSTEM STOCK
    // ============================================

    const getCurrentStock = (productId: number) => {
        const inventory = inventories.find(
            (item) => item.product_id === productId,
        );

        return inventory ? Number(inventory.quantity) : 0;
    };

    // ============================================
    // ITEM HANDLERS
    // ============================================

    const handleWarehouseChange = (value: string) => {
        if (isPending) return;

        setWarehouseId(value);
        setItems([{ ...INITIAL_ITEM }]);
    };

    const handleAddItem = () => {
        if (
            !warehouseId ||
            isLoadingData ||
            hasFetchError ||
            isPending
        ) {
            return;
        }

        setItems((prev) => [
            ...prev,
            { ...INITIAL_ITEM },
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
        field: keyof CreateStockAdjustmentItem,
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
    // VALIDATE QUANTITY
    // ============================================

    const isValidDecimal = (value: string) => {
        return /^\d+(\.\d{1,2})?$/.test(value);
    };

    // ============================================
    // SUBMIT HANDLER
    // ============================================

    const handleSubmit = () => {
        if (isPending) return;

        if (!warehouseId) {
            showToast("Silakan pilih gudang.", "warning");
            return;
        }

        if (isLoadingData) {
            showToast(
                "Tunggu sampai seluruh data selesai dimuat.",
                "warning",
            );
            return;
        }

        if (hasFetchError) {
            showToast(
                "Gagal memuat data. Silakan coba lagi.",
                "error",
            );
            return;
        }

        if (!reason.trim()) {
            showToast(
                "Alasan Stock Adjustment wajib diisi.",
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

        const hasInvalidItem = items.some((item) => {
            const quantityValue = String(item.actual_quantity).trim();
            const quantity = Number(quantityValue);

            return (
                item.product_id <= 0 ||
                quantityValue === "" ||
                !Number.isFinite(quantity) ||
                quantity < 0
            );
        });

        if (hasInvalidItem) {
            showToast(
                "Pastikan semua produk dan stok aktual sudah diisi dengan benar.",
                "warning",
            );
            return;
        }

        const hasDuplicateProduct =
            new Set(
                items.map((item) => item.product_id),
            ).size !== items.length;

        if (hasDuplicateProduct) {
            showToast(
                "Produk yang sama tidak boleh ditambahkan lebih dari satu kali.",
                "warning",
            );
            return;
        }

        const hasInvalidQuantity = items.some((item) => {
            const quantityValue = String(
                item.actual_quantity,
            ).trim();

            const quantity = Number(quantityValue);

            return (
                !isValidDecimal(quantityValue) ||
                quantity > MAX_QUANTITY
            );
        });

        if (hasInvalidQuantity) {
            showToast(
                "Stok aktual maksimal memiliki dua angka desimal dan tidak boleh melebihi batas.",
                "warning",
            );
            return;
        }

        const hasInvalidProduct = items.some((item) => {
            return !products.some(
                (product) => product.id === item.product_id,
            );
        });

        if (hasInvalidProduct) {
            showToast(
                "Terdapat produk yang tidak aktif atau tidak valid.",
                "warning",
            );
            return;
        }

        const hasChanges = items.some((item) => {
            return (
                Number(item.actual_quantity) !==
                getCurrentStock(item.product_id)
            );
        });

        if (!hasChanges) {
            showToast(
                "Tidak ada perubahan stok. Stok aktual sama dengan stok sistem.",
                "warning",
            );
            return;
        }

        // ========================================
        // CREATE STOCK ADJUSTMENT
        // ========================================

        createMutation.mutate(
            {
                warehouse_id: Number(warehouseId),
                reason: reason.trim(),
                notes: notes.trim(),
                items: items.map((item) => ({
                    product_id: item.product_id,
                    actual_quantity: String(
                        item.actual_quantity,
                    ).trim(),
                })),
            },
            {
                onSuccess: () => {
                    showToast(
                        "Transaksi Stock Adjustment berhasil dibuat.",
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
                        message ||
                            "Gagal membuat transaksi Stock Adjustment.",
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
                aria-labelledby="stock-adjustment-form-title"
                aria-describedby="stock-adjustment-form-description"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
                onClick={(event) => event.stopPropagation()}
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-adjustment-form-title"
                            className="text-base font-semibold text-gray-800 sm:text-lg"
                        >
                            Buat Stock Adjustment
                        </h2>

                        <p
                            id="stock-adjustment-form-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Sesuaikan stok sistem dengan hasil penghitungan fisik.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Tutup form Stock Adjustment"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* FORM CONTENT */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-6">
                    {/* WAREHOUSE */}
                    <div>
                        <label
                            htmlFor="adjustment-warehouse"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Gudang
                        </label>

                        <select
                            id="adjustment-warehouse"
                            value={warehouseId}
                            onChange={(e) =>
                                handleWarehouseChange(e.target.value)
                            }
                            disabled={
                                isLoadingWarehouses ||
                                isWarehousesError ||
                                isPending
                            }
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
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

                        {isWarehousesError && (
                            <p
                                className="mt-2 text-xs text-red-500"
                                role="alert"
                            >
                                Gagal memuat daftar gudang.
                            </p>
                        )}

                        {!isLoadingWarehouses &&
                            !isWarehousesError &&
                            warehouses.length === 0 && (
                                <p className="mt-2 text-xs text-gray-500">
                                    Tidak ada gudang aktif.
                                </p>
                            )}
                    </div>

                    {/* ITEMS */}
                    <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-sm font-semibold text-gray-800">
                                Daftar Barang
                            </h3>

                            <button
                                type="button"
                                onClick={handleAddItem}
                                disabled={
                                    !warehouseId ||
                                    isLoadingData ||
                                    hasFetchError ||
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
                                Pilih gudang terlebih dahulu.
                            </p>
                        ) : isLoadingProducts || isLoadingInventory ? (
                            <p
                                className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500"
                                role="status"
                            >
                                Memuat data produk dan stok...
                            </p>
                        ) : isProductsError || isInventoryError ? (
                            <div className="rounded-lg bg-red-50 p-4 text-center">
                                <p className="text-sm text-red-600">
                                    Gagal memuat data produk atau stok.
                                </p>
                            </div>
                        ) : products.length === 0 ? (
                            <p className="rounded-lg bg-yellow-50 p-4 text-center text-sm text-yellow-700">
                                Tidak ada produk aktif.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {items.map((item, index) => {
                                    const currentStock = getCurrentStock(
                                        item.product_id,
                                    );

                                    const quantityValue = String(
                                        item.actual_quantity,
                                    );

                                    const actualQuantity =
                                        Number(quantityValue);

                                    const difference =
                                        quantityValue.trim() !== "" &&
                                        Number.isFinite(actualQuantity)
                                            ? actualQuantity - currentStock
                                            : null;

                                    return (
                                        <div
                                            key={index}
                                            className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-gray-200 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_150px_150px_auto]"
                                        >
                                            {/* PRODUCT */}
                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`adjustment-product-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Produk
                                                </label>

                                                <select
                                                    id={`adjustment-product-${index}`}
                                                    value={item.product_id || ""}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "product_id",
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={isPending}
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                                                >
                                                    <option value="">
                                                        Pilih produk
                                                    </option>

                                                    {products.map((product) => {
                                                        const alreadySelected =
                                                            items.some(
                                                                (
                                                                    selected,
                                                                    selectedIndex,
                                                                ) =>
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
                                            </div>

                                            {/* SYSTEM STOCK */}
                                            <div className="min-w-0">
                                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                                    Stok Sistem
                                                </label>

                                                <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700">
                                                    {item.product_id > 0
                                                        ? currentStock.toLocaleString(
                                                            "id-ID",
                                                            {
                                                                maximumFractionDigits: 2,
                                                            },
                                                        )
                                                        : "-"}
                                                </div>
                                            </div>

                                            {/* ACTUAL STOCK */}
                                            <div className="min-w-0">
                                                <label
                                                    htmlFor={`adjustment-quantity-${index}`}
                                                    className="mb-1 block text-xs font-medium text-gray-600"
                                                >
                                                    Stok Aktual
                                                </label>

                                                <input
                                                    id={`adjustment-quantity-${index}`}
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    max={MAX_QUANTITY}
                                                    value={item.actual_quantity}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "actual_quantity",
                                                            e.target.value,
                                                        )
                                                    }
                                                    disabled={isPending}
                                                    placeholder="0.00"
                                                    className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                                                />

                                                {difference !== null &&
                                                    item.product_id > 0 && (
                                                        <p
                                                            className={`mt-1 text-xs font-medium ${
                                                                difference > 0
                                                                    ? "text-green-600"
                                                                    : difference < 0
                                                                        ? "text-red-500"
                                                                        : "text-gray-500"
                                                            }`}
                                                        >
                                                            Selisih:{" "}
                                                            {difference > 0
                                                                ? "+"
                                                                : ""}
                                                            {difference.toLocaleString(
                                                                "id-ID",
                                                                {
                                                                    maximumFractionDigits: 2,
                                                                },
                                                            )}
                                                        </p>
                                                    )}
                                            </div>

                                            {/* REMOVE */}
                                            <div className="flex items-end justify-end lg:justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveItem(index)
                                                    }
                                                    disabled={
                                                        items.length === 1 ||
                                                        isPending
                                                    }
                                                    className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                    title="Hapus barang"
                                                    aria-label={`Hapus barang nomor ${index + 1}`}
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

                        <p className="mt-3 text-xs leading-relaxed text-gray-500">
                            Stok aktual boleh bernilai 0. Selisih positif berarti stok bertambah, sedangkan selisih negatif berarti stok berkurang.
                        </p>
                    </div>

                    {/* REASON */}
                    <div>
                        <label
                            htmlFor="adjustment-reason"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Alasan
                        </label>

                        <input
                            id="adjustment-reason"
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            disabled={isPending}
                            placeholder="Contoh: Stock opname"
                            className="w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                        />
                    </div>

                    {/* NOTES */}
                    <div>
                        <label
                            htmlFor="adjustment-notes"
                            className="mb-2 block text-sm font-medium text-gray-700"
                        >
                            Catatan
                        </label>

                        <textarea
                            id="adjustment-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            disabled={isPending}
                            rows={3}
                            placeholder="Catatan tambahan (opsional)"
                            className="w-full min-w-0 resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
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
                            !warehouseId
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {isPending
                            ? "Menyimpan..."
                            : "Simpan Stock Adjustment"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockAdjustmentFormModal;
