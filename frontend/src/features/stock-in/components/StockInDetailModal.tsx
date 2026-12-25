import { X } from "lucide-react";

import { useStockInDetail } from "../hooks/useStockIn";

interface StockInDetailModalProps {
    transactionId: number | null;
    onClose: () => void;
}

const StockInDetailModal = ({
    transactionId,
    onClose,
}: StockInDetailModalProps) => {
    const {
        data,
        isLoading,
        isError,
    } = useStockInDetail(transactionId);

    const detail = data?.data;

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("id-ID", {
            dateStyle: "long",
            timeStyle: "short",
        });
    };

    const isPosted = detail?.status === "POSTED";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-in-detail-title"
        >
            <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]">

                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-in-detail-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            Detail Stock In
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Informasi lengkap transaksi barang masuk.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Tutup detail transaksi"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {isLoading ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Memuat detail transaksi...
                        </div>
                    ) : isError ? (
                        <div className="py-10 text-center text-sm text-red-500">
                            Gagal mengambil detail transaksi.
                            Silakan coba lagi.
                        </div>
                    ) : !detail ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Detail transaksi tidak ditemukan.
                        </div>
                    ) : (
                        <div className="space-y-6">

                            {/* TRANSACTION INFORMATION */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Informasi Transaksi
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                    {/* Transaction Number */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Nomor Transaksi
                                        </p>

                                        <p className="mt-1 break-all text-sm font-medium text-slate-800">
                                            {detail.transaction_number}
                                        </p>
                                    </div>

                                    {/* Status */}
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Status
                                        </p>

                                        <span
                                            className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                isPosted
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-slate-100 text-slate-700"
                                            }`}
                                        >
                                            {detail.status}
                                        </span>
                                    </div>

                                    {/* Destination Warehouse */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Gudang Tujuan
                                        </p>

                                        <p className="mt-1 break-words text-sm text-slate-800">
                                            {detail.warehouse_name}
                                        </p>

                                        <p className="text-xs text-slate-500">
                                            {detail.warehouse_code}
                                        </p>
                                    </div>

                                    {/* Created By */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Dibuat Oleh
                                        </p>

                                        <p className="mt-1 break-words text-sm text-slate-800">
                                            {detail.created_by_name}
                                        </p>
                                    </div>

                                    {/* Transaction Date */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Tanggal Transaksi
                                        </p>

                                        <p className="mt-1 text-sm text-slate-800">
                                            {formatDate(detail.created_at)}
                                        </p>
                                    </div>

                                    {/* Reason */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-slate-500">
                                            Alasan
                                        </p>

                                        <p className="mt-1 break-words text-sm text-slate-800">
                                            {detail.reason || "-"}
                                        </p>
                                    </div>
                                </div>

                                {/* Notes */}
                                <div className="mt-4 min-w-0">
                                    <p className="text-xs text-slate-500">
                                        Catatan
                                    </p>

                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">
                                        {detail.notes || "-"}
                                    </p>
                                </div>
                            </div>

                            {/* ITEMS */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-slate-800">
                                    Daftar Barang
                                </h3>

                                <div className="overflow-x-auto rounded-lg border border-slate-200">
                                    <table className="w-full min-w-[500px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                            <tr>
                                                <th className="px-3 py-3 sm:px-4">
                                                    Produk
                                                </th>

                                                <th className="px-3 py-3 sm:px-4">
                                                    SKU
                                                </th>

                                                <th className="px-3 py-3 text-right sm:px-4">
                                                    Quantity
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {detail.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-3 font-medium text-slate-800 sm:px-4">
                                                        {item.product_name}
                                                    </td>

                                                    <td className="whitespace-nowrap px-3 py-3 text-slate-600 sm:px-4">
                                                        {item.sku}
                                                    </td>

                                                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-slate-800 sm:px-4">
                                                        {Number(item.quantity).toLocaleString(
                                                            "id-ID",
                                                            {
                                                                maximumFractionDigits: 2,
                                                            },
                                                        )}{" "}
                                                        {item.unit_symbol}
                                                    </td>
                                                </tr>
                                            ))}

                                            {detail.items.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={3}
                                                        className="px-4 py-6 text-center text-slate-500"
                                                    >
                                                        Tidak ada barang.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* FOOTER */}
                <div className="flex shrink-0 justify-end border-t border-slate-200 px-4 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 sm:w-auto"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockInDetailModal;
