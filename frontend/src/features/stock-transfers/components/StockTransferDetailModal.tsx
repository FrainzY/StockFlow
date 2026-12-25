import { ArrowRight, X } from "lucide-react";

import { useStockTransferDetail } from "../hooks/useStockTransfers";

interface StockTransferDetailModalProps {
    transactionId: number;
    onClose: () => void;
}

const StockTransferDetailModal = ({
    transactionId,
    onClose,
}: StockTransferDetailModalProps) => {
    const {
        data,
        isLoading,
        isError,
    } = useStockTransferDetail(transactionId);

    const transaction = data?.data;

    const isPosted = transaction?.status === "POSTED";

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return parsedDate.toLocaleString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatQuantity = (quantity: string | number) => {
        const parsedQuantity = Number(quantity);

        if (!Number.isFinite(parsedQuantity)) {
            return "-";
        }

        return parsedQuantity.toLocaleString("id-ID", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-transfer-detail-title"
                aria-describedby="stock-transfer-detail-description"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
                onClick={(event) => event.stopPropagation()}
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="stock-transfer-detail-title"
                            className="text-base font-semibold text-gray-800 sm:text-lg"
                        >
                            Detail Stock Transfer
                        </h2>

                        <p
                            id="stock-transfer-detail-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Informasi lengkap transaksi pemindahan stok.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                        aria-label="Tutup detail transaksi"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-6">
                    {isLoading ? (
                        <p
                            role="status"
                            className="py-10 text-center text-sm text-gray-500"
                        >
                            Memuat detail transaksi...
                        </p>
                    ) : isError || !transaction ? (
                        <p
                            role="alert"
                            className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-600"
                        >
                            Gagal mengambil detail transaksi.
                        </p>
                    ) : (
                        <>
                            {/* TRANSACTION INFORMATION */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500">
                                        Nomor Transaksi
                                    </p>

                                    <p className="mt-1 break-all text-sm font-semibold text-gray-800">
                                        {transaction.transaction_number}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Status
                                    </p>

                                    <span
                                        className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                            isPosted
                                                ? "bg-green-100 text-green-700"
                                                : "bg-slate-100 text-slate-600"
                                        }`}
                                    >
                                        {transaction.status}
                                    </span>
                                </div>

                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500">
                                        Dibuat Oleh
                                    </p>

                                    <p className="mt-1 break-words text-sm font-medium text-gray-800">
                                        {transaction.created_by_name}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Tanggal Transaksi
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        {formatDate(transaction.created_at)}
                                    </p>
                                </div>
                            </div>

                            {/* WAREHOUSE INFORMATION */}
                            <div>
                                <h3 className="mb-3 text-sm font-semibold text-gray-800">
                                    Informasi Warehouse
                                </h3>

                                <div className="grid grid-cols-1 items-center gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:p-4">
                                    {/* SOURCE */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Warehouse Asal
                                        </p>

                                        <p className="mt-1 break-words font-semibold text-gray-800">
                                            {transaction.source_warehouse_name}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            {transaction.source_warehouse_code}
                                        </p>
                                    </div>

                                    <div className="flex justify-center">
                                        <ArrowRight
                                            size={22}
                                            className="text-blue-600"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    {/* DESTINATION */}
                                    <div className="min-w-0">
                                        <p className="text-xs text-gray-500">
                                            Warehouse Tujuan
                                        </p>

                                        <p className="mt-1 break-words font-semibold text-gray-800">
                                            {transaction.destination_warehouse_name}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            {transaction.destination_warehouse_code}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* REASON */}
                            <div>
                                <p className="text-xs text-gray-500">
                                    Alasan
                                </p>

                                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">
                                    {transaction.reason || "-"}
                                </p>
                            </div>

                            {/* NOTES */}
                            <div>
                                <p className="text-xs text-gray-500">
                                    Catatan
                                </p>

                                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">
                                    {transaction.notes || "-"}
                                </p>
                            </div>

                            {/* ITEMS */}
                            <div>
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-gray-800">
                                        Daftar Barang
                                    </h3>

                                    <span className="text-xs text-gray-500">
                                        {transaction.total_items} item
                                    </span>
                                </div>

                                <div className="overflow-x-auto rounded-lg border border-gray-200">
                                    <table className="w-full min-w-[500px] text-sm">
                                        <thead className="bg-gray-50 text-gray-600">
                                            <tr>
                                                <th className="px-3 py-3 text-left font-medium sm:px-4">
                                                    Produk
                                                </th>

                                                <th className="whitespace-nowrap px-3 py-3 text-right font-medium sm:px-4">
                                                    Quantity Transfer
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-200">
                                            {transaction.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-3 sm:px-4">
                                                        <p className="font-medium text-gray-800">
                                                            {item.product_name}
                                                        </p>

                                                        <p className="break-all text-xs text-gray-500">
                                                            {item.sku}
                                                        </p>
                                                    </td>

                                                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-blue-600 sm:px-4">
                                                        {formatQuantity(item.quantity)}{" "}
                                                        {item.unit_symbol}
                                                    </td>
                                                </tr>
                                            ))}

                                            {transaction.items.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={2}
                                                        className="px-4 py-6 text-center text-gray-500"
                                                    >
                                                        Tidak ada barang dalam transaksi ini.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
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

export default StockTransferDetailModal;
