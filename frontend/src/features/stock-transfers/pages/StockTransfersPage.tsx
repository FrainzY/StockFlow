import { useEffect, useState } from "react";
import { ArrowRight, Eye, Plus } from "lucide-react";

import { useStockTransfers } from "../hooks/useStockTransfers";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";

import StockTransferDetailModal from "../components/StockTransferDetailModal";
import StockTransferFormModal from "../components/StockTransferFormModal";
import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/auth.context";

const StockTransfersPage = () => {
    const { session } = useAuth();

    const canCreateStockTransaction = session
        ? getPermissions(session.user.role).canCreateStockTransaction
        : false;

    const [page, setPage] = useState(1);
    const limit = 10;

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [selectedTransactionId, setSelectedTransactionId] =
        useState<number | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);

    // ============================================
    // DEBOUNCED SEARCH
    // ============================================

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // ============================================
    // STOCK TRANSFER DATA
    // ============================================

    const {
        data,
        isLoading,
        isError,
        isFetching,
    } = useStockTransfers({
        page,
        limit,
        search: debouncedSearch,
    });

    const transactions = data?.data ?? [];
    const pagination = data?.pagination;

    // ============================================
    // FORMAT DATE
    // ============================================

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

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* PAGE HEADER */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Stock Transfer
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola pemindahan stok antar warehouse.
                    </p>
                </div>

                {canCreateStockTransaction && (
                    <button
                        type="button"
                        onClick={() => setIsFormOpen(true)}
                        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} aria-hidden="true" />
                        Tambah Stock Transfer
                    </button>
                )}
            </div>

            {/* SEARCH */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari nomor transaksi atau warehouse..."
                />
            </div>

            {/* STOCK TRANSFER DATA */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Riwayat Stock Transfer
                    </h2>
                </div>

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
                    <>
                        {isFetching && (
                            <p
                                role="status"
                                className="px-4 pt-3 text-xs text-slate-500 sm:px-5"
                            >
                                Memperbarui data...
                            </p>
                        )}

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
                                                className="hover:bg-slate-50"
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
                                                            setSelectedTransactionId(
                                                                transaction.id,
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
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {/* PAGINATION */}
                {!isLoading && !isError && transactions.length > 0 && (
                    <div className="border-t border-slate-200">
                        <div className="px-4 pt-4 sm:px-5">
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

            {/* STOCK TRANSFER DETAIL MODAL */}
            {selectedTransactionId !== null && (
                <StockTransferDetailModal
                    transactionId={selectedTransactionId}
                    onClose={() => setSelectedTransactionId(null)}
                />
            )}

            {/* STOCK TRANSFER FORM MODAL */}
            {canCreateStockTransaction && isFormOpen && (
                <StockTransferFormModal
                    onClose={() => setIsFormOpen(false)}
                />
            )}
        </div>
    );
};

export default StockTransfersPage;
