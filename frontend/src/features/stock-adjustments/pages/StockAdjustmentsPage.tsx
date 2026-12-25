import { Eye, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { useStockAdjustments } from "../hooks/useStockAdjustments";

import StockAdjustmentFormModal from "../components/StockAdjustmentFormModal";
import StockAdjustmentDetailModal from "../components/StockAdjustmentDetailModal";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";
import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/auth.context";

const StockAdjustmentsPage = () => {
    const { session } = useAuth();

    const canCreateStockTransaction = session
        ? getPermissions(session.user.role).canCreateStockTransaction
        : false;

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [page, setPage] = useState(1);
    const limit = 10;

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedTransactionId, setSelectedTransactionId] = useState<
        number | null
    >(null);

    // ============================================
    // DEBOUNCE SEARCH
    // ============================================

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // ============================================
    // FETCH DATA
    // ============================================

    const {
        data,
        isLoading,
        isError,
        isFetching,
    } = useStockAdjustments({
        page,
        limit,
        search: debouncedSearch,
    });

    const transactions = data?.data ?? [];
    const pagination = data?.pagination;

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
    // RENDER
    // ============================================

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Stock Adjustment
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola penyesuaian stok berdasarkan hasil penghitungan fisik.
                    </p>
                </div>

                {canCreateStockTransaction && (
                    <button
                        type="button"
                        onClick={() => setIsFormOpen(true)}
                        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} aria-hidden="true" />
                        Buat Stock Adjustment
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari nomor transaksi atau gudang..."
                />
            </div>

            {/* Stock Adjustment Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Riwayat Stock Adjustment
                    </h2>
                </div>

                {isFetching && !isLoading && (
                    <p
                        className="border-b border-slate-200 px-4 py-2 text-xs text-slate-500 sm:px-5"
                        role="status"
                    >
                        Memperbarui data...
                    </p>
                )}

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
                                                {(page - 1) * limit + index + 1}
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
                                                            setSelectedTransactionId(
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
                {!isLoading && !isError && transactions.length > 0 && pagination && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
                            <p className="text-sm text-slate-500">
                                Menampilkan {transactions.length} transaksi
                                {pagination.total !== undefined &&
                                    ` dari ${pagination.total} transaksi`}
                            </p>
                        </div>

                        <Pagination
                            currentPage={pagination.page}
                            totalPages={Math.max(pagination.total_pages, 1)}
                            onPageChange={setPage}
                        />
                    </div>
                )}
            </div>

            {/* Detail Modal */}
            {selectedTransactionId !== null && (
                <StockAdjustmentDetailModal
                    transactionId={selectedTransactionId}
                    onClose={() => setSelectedTransactionId(null)}
                />
            )}

            {/* Form Modal */}
            {canCreateStockTransaction && isFormOpen && (
                <StockAdjustmentFormModal
                    onClose={() => setIsFormOpen(false)}
                />
            )}
        </div>
    );
};

export default StockAdjustmentsPage;
