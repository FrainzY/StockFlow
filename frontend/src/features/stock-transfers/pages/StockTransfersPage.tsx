import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { useStockTransfers } from "../hooks/useStockTransfers";

import SearchInput from "../../../shared/components/SearchInput";

import StockTransferDetailModal from "../components/StockTransferDetailModal";
import StockTransferFormModal from "../components/StockTransferFormModal";
import StockTransfersTable from "../components/StockTransfersTable";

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

    // DEBOUNCED SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // STOCK TRANSFER DATA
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

    // HANDLERS
    const handleViewDetail = (transactionId: number) => {
        setSelectedTransactionId(transactionId);
    };

    const handleCloseDetail = () => {
        setSelectedTransactionId(null);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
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

            {/* STOCK TRANSFER TABLE */}
            <StockTransfersTable
                transactions={transactions}
                pagination={pagination}
                isLoading={isLoading}
                isError={isError}
                isFetching={isFetching}
                onViewDetail={handleViewDetail}
                onPageChange={setPage}
            />

            {/* STOCK TRANSFER DETAIL MODAL */}
            {selectedTransactionId !== null && (
                <StockTransferDetailModal
                    transactionId={selectedTransactionId}
                    onClose={handleCloseDetail}
                />
            )}

            {/* STOCK TRANSFER FORM MODAL */}
            {canCreateStockTransaction && isFormOpen && (
                <StockTransferFormModal
                    onClose={handleCloseForm}
                />
            )}
        </div>
    );
};

export default StockTransfersPage;