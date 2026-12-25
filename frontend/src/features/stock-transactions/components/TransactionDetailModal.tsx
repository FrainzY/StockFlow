import { useEffect, useRef } from "react";
import { X } from "lucide-react";

import type {
    DecimalValue,
    TransactionType,
} from "../types/transaction.types";

import { useTransactionDetail } from "../hooks/useTransactions";

interface TransactionDetailModalProps {
    transactionId: number | null;
    transactionType: TransactionType | null;
    onClose: () => void;
}

const TransactionDetailModal = ({
    transactionId,
    transactionType,
    onClose,
}: TransactionDetailModalProps) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);

    const isOpen = transactionId !== null && transactionType !== null;

    // Menjaga callback terbaru tanpa memasang ulang event listener.
    onCloseRef.current = onClose;

    const {
        data,
        isLoading,
        isError,
    } = useTransactionDetail(
        transactionType,
        transactionId,
    );

    const detail = data?.data;

    // Format Date
    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return parsedDate.toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    // Format Quantity
    const formatQuantity = (value: DecimalValue) => {
        const quantity = Number(value);

        if (!Number.isFinite(quantity)) {
            return "-";
        }

        return quantity.toLocaleString("id-ID", {
            maximumFractionDigits: 2,
        });
    };

    // Transaction Type Label
    const getTransactionTypeLabel = (type: TransactionType) => {
        const labels: Record<TransactionType, string> = {
            IN: "Stock In",
            OUT: "Stock Out",
            ADJUSTMENT: "Adjustment",
            TRANSFER: "Transfer",
        };

        return labels[type];
    };

    // Warehouse Information
    const getWarehouseInfo = () => {
        if (!detail || !transactionType) {
            return "-";
        }

        if ("source_warehouse_code" in detail) {
            return `${detail.source_warehouse_code} - ${detail.source_warehouse_name} → ${detail.destination_warehouse_code} - ${detail.destination_warehouse_name}`;
        }

        if ("warehouse_code" in detail) {
            return `${detail.warehouse_code} - ${detail.warehouse_name}`;
        }

        return "-";
    };

    // Focus Management, Escape, and Focus Trap
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousActiveElement =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        closeButtonRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onCloseRef.current();
                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const focusableElements =
                modalRef.current?.querySelectorAll<HTMLElement>(
                    [
                        "button:not([disabled])",
                        "[href]",
                        "input:not([disabled])",
                        "select:not([disabled])",
                        "textarea:not([disabled])",
                        "[tabindex]:not([tabindex='-1'])",
                    ].join(","),
                );

            if (!focusableElements || focusableElements.length === 0) {
                event.preventDefault();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (
                event.shiftKey &&
                document.activeElement === firstElement
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === lastElement
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);

            previousActiveElement?.focus();
        };
    }, [isOpen]);

    // Transaction Item Quantity
    const renderItemQuantity = (
        item: NonNullable<typeof detail>["items"][number],
    ) => {
        if ("quantity_change" in item) {
            return (
                <div>
                    <p>
                        Perubahan:{" "}
                        {formatQuantity(item.quantity_change)}
                    </p>

                    <p className="mt-1 text-xs font-normal text-slate-500">
                        Stok aktual:{" "}
                        {formatQuantity(item.actual_quantity)}
                    </p>

                    <p className="mt-1 text-xs font-normal text-slate-500">
                        Saldo setelah:{" "}
                        {formatQuantity(item.balance_after)}
                    </p>
                </div>
            );
        }

        if ("quantity" in item) {
            return (
                <>
                    {formatQuantity(item.quantity)}{" "}
                    {item.unit_symbol}
                </>
            );
        }

        return "-";
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="transaction-detail-title"
                aria-describedby="transaction-detail-description"
                aria-busy={isLoading}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="transaction-detail-title"
                            className="text-base font-semibold text-slate-800 sm:text-lg"
                        >
                            Detail Transaksi
                        </h2>

                        <p
                            id="transaction-detail-description"
                            className="mt-1 text-sm text-slate-500"
                        >
                            Informasi lengkap transaksi stok.
                        </p>
                    </div>

                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                        aria-label="Tutup detail transaksi"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* Content */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {isLoading ? (
                        <div
                            role="status"
                            className="py-12 text-center text-sm text-slate-500"
                        >
                            Memuat detail transaksi...
                        </div>
                    ) : isError || !detail ? (
                        <div
                            role="alert"
                            className="py-12 text-center text-sm text-red-500"
                        >
                            Gagal mengambil detail transaksi.
                        </div>
                    ) : (
                        <div className="space-y-5 sm:space-y-6">
                            {/* Informasi Umum */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Informasi Transaksi
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Nomor Transaksi
                                        </p>

                                        <p className="mt-1 break-all text-sm font-medium text-slate-800">
                                            {detail.transaction_number}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Status
                                        </p>

                                        <span
                                            className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                                                detail.status === "POSTED"
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}
                                        >
                                            {detail.status}
                                        </span>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Warehouse
                                        </p>

                                        <p className="mt-1 break-words text-sm font-medium text-slate-800">
                                            {getWarehouseInfo()}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Dibuat Oleh
                                        </p>

                                        <p className="mt-1 break-words text-sm font-medium text-slate-800">
                                            {detail.created_by_name || "-"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Tanggal Transaksi
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-800">
                                            {formatDate(detail.created_at)}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Jenis Transaksi
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-800">
                                            {getTransactionTypeLabel(transactionType)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Alasan Transaksi */}
                            <div className="border-t border-slate-200 pt-5">
                                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                                    Alasan Transaksi
                                </h3>

                                <p className="whitespace-pre-wrap break-words text-sm text-slate-600">
                                    {detail.reason || "-"}
                                </p>
                            </div>

                            {/* Catatan */}
                            <div>
                                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                                    Catatan
                                </h3>

                                <p className="whitespace-pre-wrap break-words text-sm text-slate-600">
                                    {detail.notes || "-"}
                                </p>
                            </div>

                            {/* Detail Produk */}
                            <div className="border-t border-slate-200 pt-5">
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Detail Produk
                                </h3>

                                <div className="overflow-x-auto rounded-lg border border-slate-200">
                                    <table className="w-full min-w-[650px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs text-slate-500">
                                            <tr>
                                                <th className="whitespace-nowrap px-3 py-3 sm:px-4">
                                                    Produk
                                                </th>

                                                <th className="whitespace-nowrap px-3 py-3 sm:px-4">
                                                    SKU
                                                </th>

                                                <th className="whitespace-nowrap px-3 py-3 sm:px-4">
                                                    Kuantitas
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {detail.items.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={3}
                                                        className="px-4 py-8 text-center text-sm text-slate-500"
                                                    >
                                                        Tidak ada detail produk.
                                                    </td>
                                                </tr>
                                            ) : (
                                                detail.items.map((item) => (
                                                    <tr key={item.id}>
                                                        <td className="px-3 py-3 sm:px-4">
                                                            <p className="font-medium text-slate-800">
                                                                {item.product_name}
                                                            </p>

                                                            <p className="mt-1 text-xs text-slate-500">
                                                                {item.unit_symbol}
                                                            </p>
                                                        </td>

                                                        <td className="whitespace-nowrap px-3 py-3 text-slate-600 sm:px-4">
                                                            {item.sku}
                                                        </td>

                                                        <td className="px-3 py-3 font-medium text-slate-700 sm:px-4">
                                                            {renderItemQuantity(item)}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TransactionDetailModal;
