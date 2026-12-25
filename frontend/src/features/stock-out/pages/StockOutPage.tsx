import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { useStockOut } from "../hooks/useStockOut";

import SearchInput from "../../../shared/components/SearchInput";

import StockOutDetailModal from "../components/StockOutDetailModal";
import StockOutFormModal from "../components/StockOutFormModal";
import StockOutTable from "../components/StockOutTable";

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

            {/* STOCK OUT TABLE */}
            <StockOutTable
                transactions={transactions}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                page={page}
                limit={limit}
                total={pagination?.total ?? 0}
                totalPages={pagination?.total_pages ?? 1}
                onViewDetail={setSelectedTransactionId}
                onPageChange={setPage}
            />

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
