import { ArrowRight, Eye } from "lucide-react";

import type {
    StockTransferHistory,
    StockTransferPagination,
} from "../types/stock-transfer.types";

import Pagination from "../../../shared/components/Pagination";

interface StockTransfersTableProps {
    transactions: StockTransferHistory[];
    pagination?: StockTransferPagination;
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    onViewDetail: (transactionId: number) => void;
    onPageChange: (page: number) => void;
}

const StockTransfersTable = ({
    transactions,
    pagination,
    isLoading,
    isError,
    isFetching,
    onViewDetail,
    onPageChange,
}: StockTransfersTableProps) => {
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
            <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Riwayat Stock Transfer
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
                    Memuat data Stock Transfer...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal mengambil data Stock Transfer.
                </div>
            ) : transactions.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Tidak ada transaksi Stock Transfer ditemukan.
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

                                <th className="px-3 py-4 sm:px-5">
                                    Warehouse Asal
                                </th>

                                <th className="px-3 py-4 sm:px-5">
                                    Warehouse Tujuan
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Total Item
                                </th>

                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Dibuat Oleh
                                </th>

                                <th className="px-3 py-4 sm:px-5">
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

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {transaction.transaction_number}
                                            </p>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-700">
                                                {transaction.source_warehouse_name}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {transaction.source_warehouse_code}
                                            </p>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <div className="flex items-center gap-2">
                                                <ArrowRight
                                                    size={15}
                                                    className="shrink-0 text-blue-500"
                                                    aria-hidden="true"
                                                />

                                                <div>
                                                    <p className="font-medium text-slate-700">
                                                        {transaction.destination_warehouse_name}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {transaction.destination_warehouse_code}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                            {transaction.total_items}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                            {transaction.created_by_name}
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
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

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {formatDate(transaction.created_at)}
                                        </td>

                                        <td className="px-3 py-4 text-right sm:px-5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onViewDetail(transaction.id)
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
                                );
                            })}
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

export default StockTransfersTable;