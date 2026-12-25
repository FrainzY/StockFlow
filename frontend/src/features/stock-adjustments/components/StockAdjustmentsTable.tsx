import { Eye } from "lucide-react";

import type {
    StockAdjustmentHistory,
    StockAdjustmentPagination,
} from "../types/stock-adjustment.types";

import Pagination from "../../../shared/components/Pagination";

interface StockAdjustmentsTableProps {
    transactions: StockAdjustmentHistory[];
    pagination?: StockAdjustmentPagination;
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    onViewDetail: (transactionId: number) => void;
    onPageChange: (page: number) => void;
}

const StockAdjustmentsTable = ({
    transactions,
    pagination,
    isLoading,
    isError,
    isFetching,
    onViewDetail,
    onPageChange,
}: StockAdjustmentsTableProps) => {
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

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Riwayat Stock Adjustment
                </h2>
            </div>

            {/* Fetching Indicator */}
            {isFetching && !isLoading && (
                <p
                    className="px-4 py-2 text-xs text-blue-600 sm:px-5"
                    role="status"
                >
                    Memperbarui data...
                </p>
            )}

            {/* LOADING / ERROR / EMPTY / DATA */}
            {isLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Memuat data Stock Adjustment...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal memuat data Stock Adjustment.
                </div>
            ) : transactions.length === 0 ? (
                <div className="p-10 text-center">
                    <p className="font-medium text-slate-700">
                        Belum ada transaksi Stock Adjustment
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                        Transaksi penyesuaian stok akan ditampilkan di sini.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    No.
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Nomor Transaksi
                                </th>

                                <th className="px-3 py-4 sm:px-5">
                                    Gudang
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 text-center sm:px-5">
                                    Total Barang
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Dibuat Oleh
                                </th>

                                <th className="px-3 py-4 text-center sm:px-5">
                                    Status
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Tanggal
                                </th>

                                <th className="px-3 py-4 text-right sm:px-5">
                                    Aksi
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {transactions.map((transaction, index) => {
                                const isPosted =
                                    transaction.status === "POSTED";

                                return (
                                    <tr
                                        key={transaction.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {pagination
                                                ? (pagination.page - 1) *
                                                      pagination.limit +
                                                  index +
                                                  1
                                                : index + 1}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 font-medium text-slate-800 sm:px-5">
                                            {transaction.transaction_number}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {transaction.warehouse_code}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {transaction.warehouse_name}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-center text-slate-600 sm:px-5">
                                            {transaction.total_items}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {transaction.created_by_name}
                                        </td>

                                        <td className="px-3 py-4 text-center sm:px-5">
                                            <span
                                                className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                                                    isPosted
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {transaction.status}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {formatDate(transaction.created_at)}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onViewDetail(
                                                            transaction.id,
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                                                    title="Lihat detail"
                                                    aria-label={`Lihat detail transaksi ${transaction.transaction_number}`}
                                                >
                                                    <Eye
                                                        size={18}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!isLoading &&
                !isError &&
                transactions.length > 0 &&
                pagination && (
                    <>
                        <div className="border-t border-slate-200">
                            <div className="px-4 pt-4 sm:px-5">
                                <p className="text-sm text-slate-500">
                                    Menampilkan {transactions.length} transaksi
                                    {` dari ${pagination.total} transaksi`}
                                </p>
                            </div>

                            <Pagination
                                currentPage={pagination.page}
                                totalPages={Math.max(
                                    pagination.total_pages,
                                    1,
                                )}
                                onPageChange={onPageChange}
                            />
                        </div>
                    </>
                )}
        </div>
    );
};

export default StockAdjustmentsTable;