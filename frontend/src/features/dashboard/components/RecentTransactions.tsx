import {
    ArrowDownToLine,
    ArrowUpFromLine,
    ArrowLeftRight,
    ClipboardList,
} from "lucide-react";

import { useRecentTransactions } from "../hooks/useRecentTransactions";

const RecentTransactions = () => {
    const {
        data,
        isPending,
        isError,
        error,
    } = useRecentTransactions();

    if (isPending) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <p className="text-sm text-slate-500">
                    Memuat riwayat transaksi...
                </p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-600">
                    Gagal mengambil riwayat transaksi: {error.message}
                </p>
            </div>
        );
    }

    const getTransactionType = (type: string) => {
        switch (type) {
            case "IN":
                return {
                    label: "Stock In",
                    icon: ArrowDownToLine,
                    color: "text-green-600",
                    background: "bg-green-50",
                };

            case "OUT":
                return {
                    label: "Stock Out",
                    icon: ArrowUpFromLine,
                    color: "text-red-600",
                    background: "bg-red-50",
                };

            case "ADJUSTMENT":
                return {
                    label: "Adjustment",
                    icon: ClipboardList,
                    color: "text-amber-600",
                    background: "bg-amber-50",
                };

            case "TRANSFER":
                return {
                    label: "Transfer",
                    icon: ArrowLeftRight,
                    color: "text-blue-600",
                    background: "bg-blue-50",
                };

            default:
                return {
                    label: type,
                    icon: ClipboardList,
                    color: "text-slate-600",
                    background: "bg-slate-50",
                };
        }
    };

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
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* Header */}
            <div className="border-b border-slate-200 p-4 sm:p-5">
                <h2 className="font-semibold text-slate-900">
                    Recent Transactions
                </h2>

                <p className="text-xs text-slate-500">
                    Latest inventory transaction activities.
                </p>
            </div>

            {/* Responsive Table */}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Transaction
                            </th>

                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Type
                            </th>

                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Warehouse
                            </th>

                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Created By
                            </th>

                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Date
                            </th>

                            <th scope="col" className="px-3 py-3 font-medium sm:px-5">
                                Status
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                        {data.transactions.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-3 py-8 text-center text-slate-500 sm:px-5"
                                >
                                    Belum ada riwayat transaksi.
                                </td>
                            </tr>
                        ) : (
                            data.transactions.map((transaction) => {
                                const transactionType = getTransactionType(
                                    transaction.type,
                                );

                                const TransactionIcon = transactionType.icon;

                                const warehouse =
                                    transaction.type === "IN"
                                        ? transaction.destination_warehouse
                                        : transaction.type === "TRANSFER"
                                          ? `${transaction.source_warehouse || "-"} → ${transaction.destination_warehouse || "-"}`
                                          : transaction.source_warehouse;

                                const isPosted = transaction.status === "POSTED";

                                return (
                                    <tr
                                        key={transaction.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-3 py-4 sm:px-5">
                                            <p className="font-medium text-slate-800">
                                                {transaction.transaction_number}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {transaction.reason || "-"}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <span
                                                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${transactionType.background} ${transactionType.color}`}
                                            >
                                                <TransactionIcon
                                                    size={14}
                                                    aria-hidden="true"
                                                />

                                                {transactionType.label}
                                            </span>
                                        </td>

                                        <td className="px-3 py-4 text-slate-600 sm:px-5">
                                            {warehouse || "-"}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {transaction.created_by || "-"}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {formatDate(transaction.created_at)}
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 sm:px-5">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    isPosted
                                                        ? "bg-green-50 text-green-600"
                                                        : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {transaction.status}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default RecentTransactions;
