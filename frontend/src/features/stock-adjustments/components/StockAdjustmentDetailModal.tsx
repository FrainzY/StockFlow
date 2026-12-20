import { useStockAdjustmentDetail } from "../hooks/useStockAdjustments";

interface StockAdjustmentDetailModalProps {
    transactionId: number;
    onClose: () => void;
}

const StockAdjustmentDetailModal = ({
    transactionId,
    onClose,
}: StockAdjustmentDetailModalProps) => {
    const {
        data,
        isLoading,
        isError,
    } = useStockAdjustmentDetail(transactionId);

    const transaction = data?.data;

    // ============================================
    // FORMAT QUANTITY
    // ============================================

    const formatQuantity = (value: string | number) => {
        const quantity = Number(value);

        if (!Number.isFinite(quantity)) {
            return "-";
        }

        return quantity.toLocaleString("id-ID", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });
    };

    // ============================================
    // FORMAT DATE
    // ============================================

    const formatDate = (value: string) => {
        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "-";
        }

        return date.toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    // ============================================
    // DIFFERENCE COLOR
    // ============================================

    const getDifferenceColor = (value: number) => {
        if (value > 0) return "text-green-600";
        if (value < 0) return "text-red-600";

        return "text-gray-600";
    };

    // ============================================
    // RENDER
    // ============================================

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="stock-adjustment-detail-title"
                aria-describedby="stock-adjustment-detail-description"
                className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >

                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
                    <div>
                        <h2
                            id="stock-adjustment-detail-title"
                            className="text-lg font-semibold text-gray-800"
                        >
                            Detail Stock Adjustment
                        </h2>

                        <p
                            id="stock-adjustment-detail-description"
                            className="mt-1 text-sm text-gray-500"
                        >
                            Informasi lengkap transaksi penyesuaian stok.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                        aria-label="Tutup detail Stock Adjustment"
                    >
                        Tutup
                    </button>
                </div>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 overflow-y-auto p-6">

                    {isLoading ? (
                        <p
                            className="py-10 text-center text-sm text-gray-500"
                            role="status"
                        >
                            Memuat detail transaksi...
                        </p>
                    ) : isError || !transaction ? (
                        <p
                            className="py-10 text-center text-sm text-red-500"
                            role="alert"
                        >
                            Gagal memuat detail transaksi.
                        </p>
                    ) : (
                        <div className="space-y-6">

                            {/* TRANSACTION INFORMATION */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Nomor Transaksi
                                    </p>

                                    <p className="mt-1 font-semibold text-gray-800">
                                        {transaction.transaction_number}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Status
                                    </p>

                                    <span
                                        className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                            transaction.status === "POSTED"
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {transaction.status}
                                    </span>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Gudang
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        {transaction.warehouse_code} -{" "}
                                        {transaction.warehouse_name}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Dibuat Oleh
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-gray-800">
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

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Total Barang
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        {transaction.items.length} produk
                                    </p>
                                </div>

                            </div>

                            {/* REASON */}
                            <div>
                                <p className="text-xs text-gray-500">
                                    Alasan
                                </p>

                                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                    {transaction.reason || "-"}
                                </p>
                            </div>

                            {/* NOTES */}
                            {transaction.notes && (
                                <div>
                                    <p className="text-xs text-gray-500">
                                        Catatan
                                    </p>

                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
                                        {transaction.notes}
                                    </p>
                                </div>
                            )}

                            {/* ITEMS TABLE */}
                            <div>
                                <h3 className="mb-3 text-sm font-semibold text-gray-800">
                                    Detail Penyesuaian Barang
                                </h3>

                                {transaction.items.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-gray-500">
                                        Tidak ada detail barang.
                                    </p>
                                ) : (
                                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                                        <table className="w-full min-w-[700px] text-sm">

                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-4 py-3 text-left font-medium text-gray-600">
                                                        No
                                                    </th>

                                                    <th className="px-4 py-3 text-left font-medium text-gray-600">
                                                        Produk
                                                    </th>

                                                    <th className="px-4 py-3 text-right font-medium text-gray-600">
                                                        Selisih
                                                    </th>

                                                    <th className="px-4 py-3 text-right font-medium text-gray-600">
                                                        Stok Aktual
                                                    </th>

                                                    <th className="px-4 py-3 text-right font-medium text-gray-600">
                                                        Stok Akhir
                                                    </th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-gray-100">
                                                {transaction.items.map((item, index) => {
                                                    const difference = Number(
                                                        item.quantity_change,
                                                    );

                                                    return (
                                                        <tr key={item.id}>
                                                            <td className="px-4 py-3 text-gray-600">
                                                                {index + 1}
                                                            </td>

                                                            <td className="px-4 py-3">
                                                                <p className="font-medium text-gray-800">
                                                                    {item.product_name}
                                                                </p>

                                                                <p className="text-xs text-gray-500">
                                                                    {item.sku}
                                                                </p>
                                                            </td>

                                                            <td
                                                                className={`px-4 py-3 text-right font-medium ${getDifferenceColor(difference)}`}
                                                            >
                                                                {difference > 0 ? "+" : ""}
                                                                {formatQuantity(difference)}{" "}
                                                                {item.unit_symbol}
                                                            </td>

                                                            <td className="px-4 py-3 text-right text-gray-700">
                                                                {formatQuantity(item.actual_quantity)}{" "}
                                                                {item.unit_symbol}
                                                            </td>

                                                            <td className="px-4 py-3 text-right font-medium text-gray-800">
                                                                {formatQuantity(item.balance_after)}{" "}
                                                                {item.unit_symbol}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>

                                        </table>
                                    </div>
                                )}

                            </div>

                        </div>
                    )}

                </div>

                {/* FOOTER */}
                <div className="flex shrink-0 justify-end border-t border-gray-200 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>
    );
};

export default StockAdjustmentDetailModal;
