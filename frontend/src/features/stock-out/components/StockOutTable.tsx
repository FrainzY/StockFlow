import { Eye } from "lucide-react";

import type { StockOutHistory } from "../types/stock-out.types";

import Pagination from "../../../shared/components/Pagination";

interface StockOutTableProps {
    transactions: StockOutHistory[];
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onViewDetail: (transactionId: number) => void;
    onPageChange: (page: number) => void;
}

const StockOutTable = ({
    transactions,
    isLoading,
    isFetching,
    isError,
    page,
    limit,
    total,
    totalPages,
    onViewDetail,
    onPageChange,
}: StockOutTableProps) => {
    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* TABLE HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-5">
                <h2 className="font-semibold text-slate-800">
                    Riwayat Stock Out
                </h2>
            </div>

            {/* Fetching Indicator */}
            {isFetching && !isLoading && !isError && (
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
                    Memuat data Stock Out...
                </div>
            ) : isError ? (
                <div className="p-10 text-center text-sm text-red-500">
                    Gagal mengambil data Stock Out.
                </div>
            ) : transactions.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                    Tidak ada transaksi Stock Out ditemukan.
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
                                    Warehouse Sumber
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
                            {transactions.map((transaction, index) => {
                                const isPosted =
                                    transaction.status === "POSTED";

                                return (
                                    <tr
                                        key={transaction.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {transaction.transaction_number}
                                            </p>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-700">
                                                {transaction.warehouse_name}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {transaction.warehouse_code}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                            {transaction.total_items}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-700 sm:px-5">
                                            {transaction.created_by_name}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${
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
                                                aria-label={`Lihat detail transaksi ${transaction.transaction_number}`}
                                                title="Lihat detail transaksi"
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

            {/* PAGINATION */}
            {!isLoading && !isError && transactions.length > 0 && (
                <div className="border-t border-slate-200">
                    <div className="px-4 pt-4 sm:px-5">
                        <p className="text-sm text-slate-500">
                            Menampilkan {transactions.length} dari {total} transaksi
                        </p>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={Math.max(totalPages, 1)}
                        onPageChange={onPageChange}
                    />
                </div>
            )}
        </div>
    );
};

export default StockOutTable;
