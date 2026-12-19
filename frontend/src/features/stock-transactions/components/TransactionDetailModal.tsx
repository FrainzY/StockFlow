
import { X } from "lucide-react";

import type {
    DecimalValue,
    StockInDetail,
    StockOutDetail,
    StockAdjustmentDetail,
    StockTransferDetail,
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
    const {
        data,
        isLoading,
        isError,
    } = useTransactionDetail(
        transactionType,
        transactionId,
    );

    const detail = data?.data;

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const getWarehouseInfo = () => {
        if (!detail) return "-";

        switch (transactionType) {
            case "IN": {
                const item = detail as StockInDetail;
                return `${item.warehouse_code} - ${item.warehouse_name}`;
            }

            case "OUT": {
                const item = detail as StockOutDetail;
                return `${item.warehouse_code} - ${item.warehouse_name}`;
            }

            case "ADJUSTMENT": {
                const item = detail as StockAdjustmentDetail;
                return `${item.warehouse_code} - ${item.warehouse_name}`;
            }

            case "TRANSFER": {
                const item = detail as StockTransferDetail;
                return `${item.source_warehouse_code} - ${item.source_warehouse_name} → ${item.destination_warehouse_code} - ${item.destination_warehouse_name}`;
            }

            default:
                return "-";
        }
    };

    const formatQuantity = (value: DecimalValue) => {
        return Number(value).toLocaleString("id-ID", {
            maximumFractionDigits: 2,
        });
    };

    if (transactionId === null || transactionType === null) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            Detail Transaksi
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Informasi lengkap transaksi stok.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="max-h-[75vh] overflow-y-auto p-6">
                    {isLoading ? (
                        <div className="py-12 text-center text-sm text-slate-500">
                            Memuat detail transaksi...
                        </div>
                    ) : isError || !detail ? (
                        <div className="py-12 text-center text-sm text-red-500">
                            Gagal mengambil detail transaksi.
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Informasi Umum */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Informasi Transaksi
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Nomor Transaksi
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-slate-800">
                                            {detail.transaction_number}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Status
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-green-700">
                                            {detail.status}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Warehouse
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-slate-800">
                                            {getWarehouseInfo()}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Dibuat Oleh
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-slate-800">
                                            {detail.created_by_name}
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
                                            {transactionType}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-slate-200 pt-5">
                                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                                    Alasan Transaksi
                                </h3>
                                <p className="text-sm text-slate-600">
                                    {detail.reason || "-"}
                                </p>
                            </div>

                            <div>
                                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                                    Catatan
                                </h3>
                                <p className="text-sm text-slate-600">
                                    {detail.notes || "-"}
                                </p>
                            </div>

                            {/* Detail Produk */}
                            <div className="border-t border-slate-200 pt-5">
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Detail Produk
                                </h3>

                                <div className="overflow-x-auto rounded-lg border border-slate-200">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-50 text-xs text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3">Produk</th>
                                                <th className="px-4 py-3">SKU</th>
                                                <th className="px-4 py-3">Kuantitas</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {detail.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium text-slate-800">
                                                            {item.product_name}
                                                        </p>
                                                    </td>

                                                    <td className="px-4 py-3 text-slate-600">
                                                        {item.sku}
                                                    </td>

                                                    <td className="px-4 py-3 font-medium text-slate-700">
                                                        {transactionType === "ADJUSTMENT" ? (
                                                            <div>
                                                                <p>
                                                                    Perubahan:{" "}
                                                                    {formatQuantity(
                                                                        (item as StockAdjustmentDetail["items"][number]).quantity_change,
                                                                    )}
                                                                </p>
                                                                <p className="mt-1 text-xs text-slate-500">
                                                                    Stok aktual:{" "}
                                                                    {formatQuantity(
                                                                        (item as StockAdjustmentDetail["items"][number]).actual_quantity,
                                                                    )}
                                                                </p>
                                                                <p className="mt-1 text-xs text-slate-500">
                                                                    Saldo setelah:{" "}
                                                                    {formatQuantity(
                                                                        (item as StockAdjustmentDetail["items"][number]).balance_after,
                                                                    )}
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                {formatQuantity(
                                                                    (item as StockInDetail["items"][number]).quantity,
                                                                )}{" "}
                                                                {item.unit_symbol}
                                                            </>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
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
