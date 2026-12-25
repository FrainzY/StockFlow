import { useEffect, useState } from "react";

import { useTransactions } from "../hooks/useTransactions";

import type {
    TransactionType,
} from "../types/transaction.types";

import SearchInput from "../../../shared/components/SearchInput";

import TransactionDetailModal from "../components/TransactionDetailModal";
import TransactionsTable from "../components/TransactionsTable";

const TransactionsPage = () => {
    const limit = 10;

    const [page, setPage] = useState(1);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [type, setType] = useState<TransactionType | "">("");

    const [selectedTransactionId, setSelectedTransactionId] =
        useState<number | null>(null);

    const [selectedTransactionType, setSelectedTransactionType] =
        useState<TransactionType | null>(null);

    // DEBOUNCE SEARCH
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    // FETCH TRANSACTIONS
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

    // HANDLERS
    const handleTypeChange = (value: TransactionType | "") => {
        setType(value);
        setPage(1);
    };

    const handleOpenDetail = (
        id: number,
        transactionType: TransactionType,
    ) => {
        setSelectedTransactionId(id);
        setSelectedTransactionType(transactionType);
    };

    const handleCloseDetail = () => {
        setSelectedTransactionId(null);
        setSelectedTransactionType(null);
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                    Transaction History
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Pantau seluruh aktivitas transaksi stok pada setiap
                    warehouse.
                </p>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:gap-4 sm:p-4">
                <div className="min-w-0 flex-1">
                    <SearchInput
                        value={search}
                        onChange={setSearch}
                        placeholder="Cari nomor transaksi atau warehouse..."
                    />
                </div>

                <select
                    value={type}
                    onChange={(event) =>
                        handleTypeChange(
                            event.target.value as TransactionType | "",
                        )
                    }
                    className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 sm:w-auto sm:min-w-44"
                    aria-label="Filter berdasarkan tipe transaksi"
                >
                    <option value="">Semua Transaksi</option>
                    <option value="IN">Stock In</option>
                    <option value="OUT">Stock Out</option>
                    <option value="ADJUSTMENT">Adjustment</option>
                    <option value="TRANSFER">Transfer</option>
                </select>
            </div>

            {/* Transactions Table */}
            <TransactionsTable
                transactions={transactions}
                pagination={pagination}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                onViewDetail={handleOpenDetail}
                onPageChange={setPage}
            />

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