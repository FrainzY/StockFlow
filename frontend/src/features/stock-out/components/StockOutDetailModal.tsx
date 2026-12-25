import { X } from "lucide-react";

import { useStockOutDetail } from "../hooks/useStockOut";

interface StockOutDetailModalProps {
    transactionId: number | null;
    onClose: () => void;
}

const StockOutDetailModal = ({
    transactionId,
    onClose,
}: StockOutDetailModalProps) => {
    const {
        data,
        isLoading,
        isError,
    } = useStockOutDetail(transactionId);

    const detail = data?.data;

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("id-ID", {
            dateStyle: "long",
            timeStyle: "short",
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-out-detail-title"
                aria-describedby="stock-out-detail-description"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-out-detail-title"
                            className="text-lg font-semibold text-gray-800"
                        >
                            Detail Stock Out
                        </h2>

                        <p
                            id="stock-out-detail-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Informasi lengkap transaksi barang keluar
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail Stock Out"
                        className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {isLoading ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            Memuat detail transaksi...
                        </p>
                    ) : isError ? (
                        <p className="py-8 text-center text-sm text-red-500">
                            Gagal mengambil detail transaksi.
                        </p>
                    ) : !detail ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            Detail transaksi tidak ditemukan.
                        </p>
                    ) : (
                        <div className="space-y-6">
                            {/* TRANSACTION INFORMATION */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-gray-800">
                                    Informasi Transaksi
                                </h3>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Nomor Transaksi
                                        </p>

                                        <p className="mt-1 break-all text-sm font-medium text-gray-800">
                                            {detail.transaction_number}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Status
                                        </p>

                                        <span
                                            className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                detail.status === "POSTED"
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {detail.status}
                                        </span>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Gudang Sumber
                                        </p>

                                        <p className="mt-1 break-words text-sm text-gray-800">
                                            {detail.warehouse_name}
                                        </p>

                                        <p className="text-xs text-gray-500">
                                            {detail.warehouse_code}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Dibuat Oleh
                                        </p>

                                        <p className="mt-1 break-words text-sm text-gray-800">
                                            {detail.created_by_name}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Tanggal Transaksi
                                        </p>

                                        <p className="mt-1 text-sm text-gray-800">
                                            {formatDate(detail.created_at)}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Alasan
                                        </p>

                                        <p className="mt-1 break-words text-sm text-gray-800">
                                            {detail.reason || "-"}
                                        </p>
                                    </div>
                                </div>

                                {/* NOTES */}
                                <div className="mt-4 min-w-0">
                                    <p className="text-xs text-gray-500">
                                        Catatan
                                    </p>

                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">
                                        {detail.notes || "-"}
                                    </p>
                                </div>
                            </div>

                            {/* ITEMS */}
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-gray-800">
                                    Daftar Barang
                                </h3>

                                <div className="overflow-x-auto rounded-lg border border-gray-200">
                                    <table className="w-full min-w-[500px] text-left text-sm">
                                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                            <tr>
                                                <th className="px-3 py-3 sm:px-4">
                                                    Produk
                                                </th>

                                                <th className="px-3 py-3 sm:px-4">
                                                    SKU
                                                </th>

                                                <th className="px-3 py-3 text-right sm:px-4">
                                                    Quantity Keluar
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">
                                            {detail.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-3 font-medium text-gray-800 sm:px-4">
                                                        {item.product_name}
                                                    </td>

                                                    <td className="whitespace-nowrap px-3 py-3 text-gray-600 sm:px-4">
                                                        {item.sku}
                                                    </td>

                                                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-gray-800 sm:px-4">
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
                                                        className="px-4 py-6 text-center text-gray-500"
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
                <div className="flex shrink-0 justify-end border-t border-gray-200 px-4 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200 sm:w-auto"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockOutDetailModal;
