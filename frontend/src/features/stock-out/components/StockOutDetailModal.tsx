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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-out-detail-title"
                aria-describedby="stock-out-detail-description"
                className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
            >

                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
                    <div>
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
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 overflow-y-auto p-6">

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

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Nomor Transaksi
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-gray-800">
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

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Gudang Sumber
                                        </p>

                                        <p className="mt-1 text-sm text-gray-800">
                                            {detail.warehouse_name}
                                        </p>

                                        <p className="text-xs text-gray-500">
                                            {detail.warehouse_code}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Dibuat Oleh
                                        </p>

                                        <p className="mt-1 text-sm text-gray-800">
                                            {detail.created_by_name}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Tanggal Transaksi
                                        </p>

                                        <p className="mt-1 text-sm text-gray-800">
                                            {formatDate(detail.created_at)}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Alasan
                                        </p>

                                        <p className="mt-1 text-sm text-gray-800">
                                            {detail.reason || "-"}
                                        </p>
                                    </div>

                                </div>

                                <div className="mt-4">
                                    <p className="text-xs text-gray-500">
                                        Catatan
                                    </p>

                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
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
                                    <table className="w-full text-left text-sm">

                                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                            <tr>
                                                <th className="px-4 py-3">
                                                    Produk
                                                </th>

                                                <th className="px-4 py-3">
                                                    SKU
                                                </th>

                                                <th className="px-4 py-3 text-right">
                                                    Quantity Keluar
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">
                                            {detail.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium text-gray-800">
                                                            {item.product_name}
                                                        </p>
                                                    </td>

                                                    <td className="px-4 py-3 text-gray-600">
                                                        {item.sku}
                                                    </td>

                                                    <td className="px-4 py-3 text-right font-medium text-gray-800">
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
                <div className="flex shrink-0 justify-end border-t border-gray-200 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>
    );
};

export default StockOutDetailModal;
