import { Eye, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { useStockAdjustments } from "../hooks/useStockAdjustments";

import StockAdjustmentFormModal from "../components/StockAdjustmentFormModal";
import StockAdjustmentDetailModal from "../components/StockAdjustmentDetailModal";

import SearchInput from "../../../shared/components/SearchInput";
import Pagination from "../../../shared/components/Pagination";

const StockAdjustmentsPage = () => {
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
        <div className="space-y-6">

            {/* HEADER */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Stock Adjustment
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Kelola penyesuaian stok berdasarkan hasil penghitungan fisik.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsFormOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} aria-hidden="true" />
                    Buat Stock Adjustment
                </button>
            </div>

            {/* SEARCH */}
            <div className="rounded-xl border border-gray-200 bg-white p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari nomor transaksi atau gudang..."
                />
            </div>

            {/* TABLE */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

                {/* FETCHING INDICATOR */}
                {isFetching && !isLoading && (
                    <p
                        className="border-b border-gray-100 px-4 py-2 text-xs text-gray-500"
                        role="status"
                    >
                        Memperbarui data...
                    </p>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-sm">

                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left font-medium text-gray-600">
                                    No
                                </th>

                                <th className="px-4 py-3 text-left font-medium text-gray-600">
                                    Nomor Transaksi
                                </th>

                                <th className="px-4 py-3 text-left font-medium text-gray-600">
                                    Gudang
                                </th>

                                <th className="px-4 py-3 text-center font-medium text-gray-600">
                                    Total Barang
                                </th>

                                <th className="px-4 py-3 text-left font-medium text-gray-600">
                                    Dibuat Oleh
                                </th>

                                <th className="px-4 py-3 text-center font-medium text-gray-600">
                                    Status
                                </th>

                                <th className="px-4 py-3 text-left font-medium text-gray-600">
                                    Tanggal
                                </th>

                                <th className="px-4 py-3 text-center font-medium text-gray-600">
                                    Aksi
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-10 text-center text-gray-500"
                                    >
                                        Memuat data Stock Adjustment...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-10 text-center text-red-500"
                                    >
                                        Gagal memuat data Stock Adjustment.
                                    </td>
                                </tr>
                            ) : transactions.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-10 text-center text-gray-500"
                                    >
                                        Belum ada transaksi Stock Adjustment.
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((transaction, index) => {
                                    const isPosted =
                                        transaction.status === "POSTED";

                                    return (
                                        <tr
                                            key={transaction.id}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className="px-4 py-3 text-gray-600">
                                                {(page - 1) * limit + index + 1}
                                            </td>

                                            <td className="px-4 py-3 font-medium text-gray-800">
                                                {transaction.transaction_number}
                                            </td>

                                            <td className="px-4 py-3">
                                                <p className="font-medium text-gray-800">
                                                    {transaction.warehouse_code}
                                                </p>

                                                <p className="text-xs text-gray-500">
                                                    {transaction.warehouse_name}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3 text-center text-gray-700">
                                                {transaction.total_items}
                                            </td>

                                            <td className="px-4 py-3 text-gray-700">
                                                {transaction.created_by_name}
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                        isPosted
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {transaction.status}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3 text-gray-600">
                                                {formatDate(transaction.created_at)}
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedTransactionId(
                                                            transaction.id,
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                                                    title="Lihat detail"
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
                                })
                            )}

                        </tbody>
                    </table>
                </div>

                {/* PAGINATION */}
                {pagination && (
                    <div className="border-t border-gray-200 px-4 py-3">
                        <Pagination
                            currentPage={pagination.page}
                            totalPages={pagination.total_pages}
                            onPageChange={setPage}
                        />
                    </div>
                )}

            </div>

            {/* DETAIL MODAL */}
            {selectedTransactionId !== null && (
                <StockAdjustmentDetailModal
                    transactionId={selectedTransactionId}
                    onClose={() => setSelectedTransactionId(null)}
                />
            )}

            {/* FORM MODAL */}
            {isFormOpen && (
                <StockAdjustmentFormModal
                    onClose={() => setIsFormOpen(false)}
                />
            )}

        </div>
    );
};

export default StockAdjustmentsPage;
