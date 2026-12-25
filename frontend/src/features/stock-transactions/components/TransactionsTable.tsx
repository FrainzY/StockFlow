import { Eye } from "lucide-react";

import type {
    Transaction,
    TransactionPagination,
    TransactionType,
} from "../types/transaction.types";

import Pagination from "../../../shared/components/Pagination";

interface TransactionsTableProps {
    transactions: Transaction[];
    pagination?: TransactionPagination;
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    onViewDetail: (
        transactionId: number,
        transactionType: TransactionType,
    ) => void;
    onPageChange: (page: number) => void;
}

const TransactionsTable = ({
    transactions,
    pagination,
    isLoading,
    isFetching,
    isError,
    onViewDetail,
    onPageChange,
}: TransactionsTableProps) => {
    // TRANSACTION TYPE LABEL
    const getTransactionTypeLabel = (type: TransactionType) => {
        const labels: Record<TransactionType, string> = {
            IN: "Stock In",
            OUT: "Stock Out",
            ADJUSTMENT: "Adjustment",
            TRANSFER: "Transfer",
        };

        return labels[type];
    };

    // TRANSACTION TYPE STYLE
    const getTransactionTypeStyle = (type: TransactionType) => {
        const styles: Record<TransactionType, string> = {
            IN: "bg-green-100 text-green-700",
            OUT: "bg-orange-100 text-orange-700",
            ADJUSTMENT: "bg-purple-100 text-purple-700",
            TRANSFER: "bg-blue-100 text-blue-700",
        };

        return styles[type];
    };

    // FORMAT DATE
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
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Table Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Daftar Transaksi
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
                    Memuat data transaksi...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal mengambil data transaksi.
                </div>
            ) : transactions.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Tidak ada transaksi ditemukan.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    No.
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Nomor Transaksi
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Tipe
                                </th>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Warehouse
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Total Item
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Dibuat Oleh
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Status
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Tanggal
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 text-right sm:px-5">
                                    Aksi
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {transactions.map((transaction, index) => (
                                <tr
                                    key={transaction.id}
                                    className="transition hover:bg-slate-50"
                                >
                                    {/* Number */}
                                    <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                        {pagination
                                            ? (pagination.page - 1) *
                                                  pagination.limit +
                                              index +
                                              1
                                            : index + 1}
                                    </td>

                                    {/* Transaction Number */}
                                    <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                        <p className="font-medium text-slate-800">
                                            {transaction.transaction_number}
                                        </p>
                                    </td>

                                    {/* Transaction Type */}
                                    <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                        <span
                                            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getTransactionTypeStyle(transaction.type)}`}
                                        >
                                            {getTransactionTypeLabel(
                                                transaction.type,
                                            )}
                                        </span>
                                    </td>

                                    {/* Warehouse */}
                                    <td className="px-3 py-4 sm:px-5">
                                        {transaction.type === "TRANSFER" ? (
                                            <div className="whitespace-nowrap">
                                                <p className="text-slate-700">
                                                    {transaction.source_warehouse_code ??
                                                        "-"}
                                                    {" → "}
                                                    {transaction.destination_warehouse_code ??
                                                        "-"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {transaction.source_warehouse_name ??
                                                        "-"}
                                                    {" → "}
                                                    {transaction.destination_warehouse_name ??
                                                        "-"}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="whitespace-nowrap">
                                                <p className="font-medium text-slate-700">
                                                    {transaction.type === "IN"
                                                        ? transaction.destination_warehouse_name ??
                                                          "-"
                                                        : transaction.source_warehouse_name ??
                                                          "-"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {transaction.type === "IN"
                                                        ? transaction.destination_warehouse_code ??
                                                          "-"
                                                        : transaction.source_warehouse_code ??
                                                          "-"}
                                                </p>
                                            </div>
                                        )}
                                    </td>

                                    {/* Total Items */}
                                    <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                        {transaction.total_items}
                                    </td>

                                    {/* Created By */}
                                    <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                        {transaction.created_by_name}
                                    </td>

                                    {/* Status */}
                                    <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                transaction.status === "POSTED"
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}
                                        >
                                            {transaction.status}
                                        </span>
                                    </td>

                                    {/* Date */}
                                    <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                        {formatDate(transaction.created_at)}
                                    </td>

                                    {/* Actions */}
                                    <td className="whitespace-nowrap px-3 py-4 text-right sm:px-5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onViewDetail(
                                                    transaction.id,
                                                    transaction.type,
                                                )
                                            }
                                            className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                                            title="Lihat detail transaksi"
                                            aria-label={`Lihat detail transaksi ${transaction.transaction_number}`}
                                        >
                                            <Eye
                                                size={18}
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!isLoading &&
                !isError &&
                transactions.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
                            <p className="text-sm text-slate-500">
                                Menampilkan {transactions.length} dari{" "}
                                {pagination?.total ?? 0} transaksi
                            </p>
                        </div>

                        <Pagination
                            currentPage={pagination?.page ?? 1}
                            totalPages={Math.max(
                                pagination?.total_pages ?? 1,
                                1,
                            )}
                            onPageChange={onPageChange}
                        />
                    </div>
                )}
        </div>
    );
};

export default TransactionsTable;