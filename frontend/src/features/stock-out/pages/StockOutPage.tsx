import { useEffect, useState } from "react";
import { Eye, Plus } from "lucide-react";

import { useStockOut } from "../hooks/useStockOut";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";

import StockOutDetailModal from "../components/StockOutDetailModal";
import StockOutFormModal from "../components/StockOutFormModal";
import { useAuth } from "../../auth/context/auth.context";
import { getPermissions } from "../../../lib/permissions";

const StockOutPage = () => {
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

    // DEBOUNCED SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // STOCK OUT DATA
    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useStockOut({
        page,
        limit,
        search: debouncedSearch,
    });

    const transactions = data?.data ?? [];
    const pagination = data?.pagination;

    // FORMAT DATE
    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("id-ID", {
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
                        Stock Out
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola transaksi barang keluar dari warehouse.
                    </p>
                </div>

                {canCreateStockTransaction && (
                    <button
                        type="button"
                        onClick={() => setIsFormOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} aria-hidden="true" />
                        Tambah Stock Out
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

            {/* STOCK OUT DATA */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {/* TABLE HEADER */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Riwayat Stock Out
                    </h2>

                    {isFetching && !isLoading && !isError && (
                        <span
                            className="text-xs text-blue-600"
                            role="status"
                        >
                            Memperbarui data...
                        </span>
                    )}
                </div>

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
                                {transactions.map((transaction, index) => (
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
                                                    transaction.status === "POSTED"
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
                                                aria-label={`Lihat detail transaksi ${transaction.transaction_number}`}
                                                title="Lihat detail transaksi"
                                            >
                                                <Eye size={18} aria-hidden="true" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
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

            {/* STOCK OUT DETAIL MODAL */}
            {selectedTransactionId !== null && (
                <StockOutDetailModal
                    transactionId={selectedTransactionId}
                    onClose={() => setSelectedTransactionId(null)}
                />
            )}

            {/* STOCK OUT FORM MODAL */}
            {canCreateStockTransaction && isFormOpen && (
                <StockOutFormModal
                    onClose={() => setIsFormOpen(false)}
                />
            )}
        </div>
    );
};

export default StockOutPage;
