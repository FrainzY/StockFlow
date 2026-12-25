import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { useStockAdjustments } from "../hooks/useStockAdjustments";

import StockAdjustmentFormModal from "../components/StockAdjustmentFormModal";
import StockAdjustmentDetailModal from "../components/StockAdjustmentDetailModal";
import StockAdjustmentsTable from "../components/StockAdjustmentsTable";

import SearchInput from "../../../shared/components/SearchInput";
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

    // DEBOUNCED SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // STOCK ADJUSTMENT DATA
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
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Stock Adjustment
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola penyesuaian stok berdasarkan hasil penghitungan
                        fisik.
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
            <StockAdjustmentsTable
                transactions={transactions}
                pagination={pagination}
                isLoading={isLoading}
                isError={isError}
                isFetching={isFetching}
                onViewDetail={handleViewDetail}
                onPageChange={setPage}
            />

            {/* Detail Modal */}
            {selectedTransactionId !== null && (
                <StockAdjustmentDetailModal
                    transactionId={selectedTransactionId}
                    onClose={handleCloseDetail}
                />
            )}

            {/* Form Modal */}
            {canCreateStockTransaction && isFormOpen && (
                <StockAdjustmentFormModal
                    onClose={handleCloseForm}
                />
            )}
        </div>
    );
};

export default StockAdjustmentsPage;