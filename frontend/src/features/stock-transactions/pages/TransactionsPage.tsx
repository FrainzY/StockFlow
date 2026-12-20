import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

import { useTransactions } from "../hooks/useTransactions";

import type {
    TransactionType,
} from "../types/transaction.types";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";

import TransactionDetailModal from "../components/TransactionDetailModal";

const TransactionsPage = () => {
    const limit = 10;

    const [page, setPage] = useState(1);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [type, setType] = useState<TransactionType | "">("");

    const [selectedTransactionId, setSelectedTransactionId] = useState<number | null>(null);
    const [selectedTransactionType, setSelectedTransactionType] = useState<TransactionType | null>(null);

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // Fetch Transactions
    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useTransactions({
        page,
        limit,
        search: debouncedSearch,
        type,
    });

    const transactions = data?.data ?? [];
    const pagination = data?.pagination;

    // Transaction Type Label
    const getTransactionTypeLabel = (type: TransactionType) => {
        const labels: Record<TransactionType, string> = {
            IN: "Stock In",
            OUT: "Stock Out",
            ADJUSTMENT: "Adjustment",
            TRANSFER: "Transfer",
        };

        return labels[type];
    };

    // Transaction Type Style
    const getTransactionTypeStyle = (type: TransactionType) => {
        const styles: Record<TransactionType, string> = {
            IN: "bg-green-100 text-green-700",
            OUT: "bg-orange-100 text-orange-700",
            ADJUSTMENT: "bg-purple-100 text-purple-700",
            TRANSFER: "bg-blue-100 text-blue-700",
        };

        return styles[type];
    };

    // Format Date
    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return parsedDate.toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    // Open Transaction Detail
    const handleOpenDetail = (
        id: number,
        type: TransactionType,
    ) => {
        setSelectedTransactionId(id);
        setSelectedTransactionType(type);
    };

    // Close Transaction Detail
    const handleCloseDetail = () => {
        setSelectedTransactionId(null);
        setSelectedTransactionType(null);
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-800">
                    Transaction History
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Pantau seluruh aktivitas transaksi stok pada setiap warehouse.
                </p>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
                <div className="flex-1">
                    <SearchInput
                        value={search}
                        onChange={setSearch}
                        placeholder="Cari nomor transaksi atau warehouse..."
                    />
                </div>

                <select
                    value={type}
                    onChange={(event) => {
                        setType(event.target.value as TransactionType | "");
                        setPage(1);
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
                    aria-label="Filter berdasarkan tipe transaksi"
                >
                    <option value="">Semua Transaksi</option>
                    <option value="IN">Stock In</option>
                    <option value="OUT">Stock Out</option>
                    <option value="ADJUSTMENT">Adjustment</option>
                    <option value="TRANSFER">Transfer</option>
                </select>
            </div>

            {/* Transaction Data */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h2 className="font-semibold text-slate-800">
                        Daftar Transaksi
                    </h2>

                    {isFetching && !isLoading && (
                        <span className="text-xs text-blue-600">
                            Memperbarui data...
                        </span>
                    )}
                </div>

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
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        No.
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Nomor Transaksi
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Tipe
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Warehouse
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Total Item
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Dibuat Oleh
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Status
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4">
                                        Tanggal
                                    </th>
                                    <th className="whitespace-nowrap px-6 py-4 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {transactions.map((transaction, index) => (
                                    <tr
                                        key={transaction.id}
                                        className="hover:bg-slate-50"
                                    >
                                        {/* Number */}
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        {/* Transaction Number */}
                                        <td className="whitespace-nowrap px-6 py-4">
                                            <p className="font-medium text-slate-800">
                                                {transaction.transaction_number}
                                            </p>
                                        </td>

                                        {/* Transaction Type */}
                                        <td className="whitespace-nowrap px-6 py-4">
                                            <span
                                                className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getTransactionTypeStyle(transaction.type)}`}
                                            >
                                                {getTransactionTypeLabel(transaction.type)}
                                            </span>
                                        </td>

                                        {/* Warehouse */}
                                        <td className="px-6 py-4">
                                            {transaction.type === "TRANSFER" ? (
                                                <div className="whitespace-nowrap">
                                                    <p className="text-slate-700">
                                                        {transaction.source_warehouse_code ?? "-"}
                                                        {" → "}
                                                        {transaction.destination_warehouse_code ?? "-"}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {transaction.source_warehouse_name ?? "-"}
                                                        {" → "}
                                                        {transaction.destination_warehouse_name ?? "-"}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="whitespace-nowrap">
                                                    <p className="font-medium text-slate-700">
                                                        {transaction.type === "IN"
                                                            ? transaction.destination_warehouse_name ?? "-"
                                                            : transaction.source_warehouse_name ?? "-"}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {transaction.type === "IN"
                                                            ? transaction.destination_warehouse_code ?? "-"
                                                            : transaction.source_warehouse_code ?? "-"}
                                                    </p>
                                                </div>
                                            )}
                                        </td>

                                        {/* Total Items */}
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                                            {transaction.total_items}
                                        </td>

                                        {/* Created By */}
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                                            {transaction.created_by_name}
                                        </td>

                                        {/* Status */}
                                        <td className="whitespace-nowrap px-6 py-4">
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
                                        <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                                            {formatDate(transaction.created_at)}
                                        </td>

                                        {/* Actions */}
                                        <td className="whitespace-nowrap px-6 py-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenDetail(
                                                    transaction.id,
                                                    transaction.type,
                                                )}
                                                className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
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
                {!isLoading && !isError && transactions.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-6 pt-4">
                            <p className="text-sm text-slate-500">
                                Menampilkan {transactions.length} dari{" "}
                                {pagination?.total ?? 0} transaksi
                            </p>
                        </div>

                        <Pagination
                            currentPage={page}
                            totalPages={Math.max(
                                pagination?.total_pages ?? 1,
                                1,
                            )}
                            onPageChange={setPage}
                        />
                    </div>
                )}
            </div>

            {/* Transaction Detail Modal */}
            <TransactionDetailModal
                transactionId={selectedTransactionId}
                transactionType={selectedTransactionType}
                onClose={handleCloseDetail}
            />
        </div>
    );
};

export default TransactionsPage;