import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

import { useProducts } from "../../products/hooks/useProducts";
import { useWarehouses } from "../../warehouses/hooks/useWarehouses";

import { useCreateStockIn } from "../hooks/useStockInMutations";

import type {
    CreateStockInItem,
} from "../types/stock-in.types";

import { useToast } from "../../../shared/hooks/useToast";

interface StockInFormModalProps {
    onClose: () => void;
}

const MAX_QUANTITY = 9999999999999.99;

const StockInFormModal = ({
    onClose,
}: StockInFormModalProps) => {
    const [warehouseId, setWarehouseId] = useState("");
    const [reason, setReason] = useState("");
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState<CreateStockInItem[]>([
        {
            product_id: 0,
            quantity: "",
        },
    ]);

    const { showToast } = useToast();

    // MASTER DATA
    const {
        data: productData,
        isLoading: isLoadingProducts,
        isError: isProductError,
    } = useProducts({
        page: 1,
        limit: 100,
    });

    const {
        data: warehouseData,
        isLoading: isLoadingWarehouses,
        isError: isWarehouseError,
    } = useWarehouses({
        page: 1,
        limit: 100,
    });

    const createMutation = useCreateStockIn();

    const isPending = createMutation.isPending;

    const products = (productData?.products ?? []).filter(
        (product) => product.status.toLowerCase() === "active",
    );

    const warehouses = (warehouseData?.data ?? []).filter(
        (warehouse) => warehouse.status.toLowerCase() === "active",
    );

    // ITEM HANDLERS
    const handleAddItem = () => {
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
        field: keyof CreateStockInItem,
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

    // SUBMIT HANDLER
    const handleSubmit = () => {
        if (isPending) return;

        if (isProductError || isWarehouseError) {
            showToast(
                "Gagal memuat data produk atau warehouse. Silakan coba lagi.",
                "error",
            );
            return;
        }

        if (!warehouseId) {
            showToast(
                "Silakan pilih gudang tujuan.",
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

        // Validate product and quantity
        const hasInvalidItem = items.some((item) => {
            const quantity = Number(item.quantity);

            return (
                item.product_id <= 0 ||
                !Number.isFinite(quantity) ||
                quantity <= 0
            );
        });

        if (hasInvalidItem) {
            showToast(
                "Pastikan semua produk dan quantity sudah diisi dengan benar.",
                "warning",
            );
            return;
        }

        // Validate duplicate products
        const hasDuplicateProduct =
            new Set(items.map((item) => item.product_id)).size !== items.length;

        if (hasDuplicateProduct) {
            showToast(
                "Produk yang sama tidak boleh ditambahkan lebih dari satu kali.",
                "warning",
            );
            return;
        }

        // Validate decimal precision and maximum quantity
        const hasInvalidDecimal = items.some((item) => {
            const quantityString = String(item.quantity).trim();
            const quantity = Number(quantityString);

            const decimalPattern = /^\d+(\.\d{1,2})?$/;

            return (
                !decimalPattern.test(quantityString) ||
                quantity > MAX_QUANTITY
            );
        });

        if (hasInvalidDecimal) {
            showToast(
                "Quantity harus lebih dari 0, maksimal dua angka desimal, dan tidak melebihi batas yang diizinkan.",
                "warning",
            );
            return;
        }

        createMutation.mutate(
            {
                destination_warehouse_id: Number(warehouseId),
                reason: reason.trim(),
                notes: notes.trim(),
                items,
            },
            {
                onSuccess: () => {
                    showToast(
                        "Transaksi Stock In berhasil dibuat.",
                        "success",
                    );

                    onClose();
                },
                onError: () => {
                    showToast(
                        "Gagal membuat transaksi Stock In.",
                        "error",
                    );
                },
            },
        );
    };

    const hasNoProducts =
        !isLoadingProducts &&
        !isProductError &&
        products.length === 0;

    const hasNoWarehouses =
        !isLoadingWarehouses &&
        !isWarehouseError &&
        warehouses.length === 0;

    const isFormDisabled =
        isPending ||
        isLoadingProducts ||
        isLoadingWarehouses ||
        isProductError ||
        isWarehouseError ||
        hasNoProducts ||
        hasNoWarehouses;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-in-form-title"
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    handleSubmit();
                }}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-in-form-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            Buat Stock In
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Tambahkan transaksi barang masuk.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Tutup form Stock In"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* FORM CONTENT */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-6">

                    {/* WAREHOUSE */}
                    <div>
                        <label
                            htmlFor="stock-in-warehouse"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Gudang Tujuan
                        </label>

                        <select
                            id="stock-in-warehouse"
                            value={warehouseId}
                            onChange={(event) =>
                                setWarehouseId(event.target.value)
                            }
                            disabled={
                                isPending ||
                                isLoadingWarehouses ||
                                isWarehouseError ||
                                hasNoWarehouses
                            }
                            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                        >
                            <option value="">
                                {isLoadingWarehouses
                                    ? "Memuat gudang..."
                                    : isWarehouseError
                                        ? "Gagal memuat gudang"
                                        : hasNoWarehouses
                                            ? "Tidak ada gudang aktif"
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

                        {isWarehouseError && (
                            <p className="mt-1 text-xs text-red-500" role="alert">
                                Gagal mengambil daftar warehouse.
                            </p>
                        )}

                        {hasNoWarehouses && (
                            <p className="mt-1 text-xs text-amber-600">
                                Belum ada warehouse aktif.
                            </p>
                        )}
                    </div>

                    {/* ITEMS */}
                    <div className="min-w-0">
                        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <h3 className="text-sm font-semibold text-slate-800">
                                Daftar Barang
                            </h3>

                            <button
                                type="button"
                                onClick={handleAddItem}
                                disabled={isFormDisabled}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                <Plus size={16} aria-hidden="true" />
                                Tambah Barang
                            </button>
                        </div>

                        {isProductError && (
                            <p
                                className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                                role="alert"
                            >
                                Gagal mengambil daftar produk. Silakan coba lagi.
                            </p>
                        )}

                        {hasNoProducts && (
                            <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                                Belum ada produk aktif yang tersedia.
                            </p>
                        )}

                        <div className="space-y-3">
                            {items.map((item, index) => (
                                <div
                                    key={index}
                                    className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:p-4"
                                >
                                    {/* PRODUCT */}
                                    <div className="min-w-0">
                                        <label
                                            htmlFor={`stock-in-product-${index}`}
                                            className="mb-1 block text-xs font-medium text-slate-600"
                                        >
                                            Produk
                                        </label>

                                        <select
                                            id={`stock-in-product-${index}`}
                                            value={item.product_id || ""}
                                            onChange={(event) =>
                                                handleItemChange(
                                                    index,
                                                    "product_id",
                                                    event.target.value,
                                                )
                                            }
                                            disabled={isFormDisabled}
                                            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                                        >
                                            <option value="">
                                                {isLoadingProducts
                                                    ? "Memuat produk..."
                                                    : "Pilih produk"}
                                            </option>

                                            {products.map((product) => (
                                                <option
                                                    key={product.id}
                                                    value={product.id}
                                                >
                                                    {product.sku} - {product.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* QUANTITY */}
                                    <div className="min-w-0">
                                        <label
                                            htmlFor={`stock-in-quantity-${index}`}
                                            className="mb-1 block text-xs font-medium text-slate-600"
                                        >
                                            Quantity
                                        </label>

                                        <input
                                            id={`stock-in-quantity-${index}`}
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            max={MAX_QUANTITY}
                                            value={item.quantity}
                                            onChange={(event) =>
                                                handleItemChange(
                                                    index,
                                                    "quantity",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="0.00"
                                            disabled={isPending}
                                            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                                        />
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
                            ))}
                        </div>
                    </div>

                    {/* REASON */}
                    <div>
                        <label
                            htmlFor="stock-in-reason"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Alasan
                        </label>

                        <input
                            id="stock-in-reason"
                            type="text"
                            value={reason}
                            onChange={(event) =>
                                setReason(event.target.value)
                            }
                            placeholder="Contoh: Penerimaan barang"
                            disabled={isPending}
                            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                    </div>

                    {/* NOTES */}
                    <div>
                        <label
                            htmlFor="stock-in-notes"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Catatan
                        </label>

                        <textarea
                            id="stock-in-notes"
                            value={notes}
                            onChange={(event) =>
                                setNotes(event.target.value)
                            }
                            rows={3}
                            placeholder="Catatan tambahan (opsional)"
                            disabled={isPending}
                            className="w-full min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                    </div>
                </div>

                {/* FOOTER */}
                <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 px-4 py-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        Batal
                    </button>

                    <button
                        type="submit"
                        disabled={isFormDisabled || isPending}
                        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {isPending
                            ? "Menyimpan..."
                            : "Simpan Stock In"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default StockInFormModal;
