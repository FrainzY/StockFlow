import { Plus, Users, Pencil, UserCheck, UserX } from "lucide-react";
import { useEffect, useState } from "react";

import { useUsers } from "../hooks/useUsers";
import { useUpdateUserStatus } from "../hooks/useUserMutations";
import type { User } from "../types/user.types";

import Pagination from "../../../shared/components/Pagination";
import SearchInput from "../../../shared/components/SearchInput";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { useToast } from "../../../shared/hooks/useToast";
import UserFormModal from "../components/UserFormModal";
import { useAuth } from "../../auth/context/useAuth";

const UsersPage = () => {
    const { session } = useAuth();
    const isAdmin = session?.user.role === "admin";

    const { showToast } = useToast();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [pendingUser, setPendingUser] = useState<User | null>(null);

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const updateUserStatusMutation = useUpdateUserStatus();

    const limit = 10;

    // Debounce pencarian agar API tidak dipanggil setiap kali mengetik.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const {
        data,
        isLoading,
        isError,
        error,
    } = useUsers({
        page,
        limit,
        search: debouncedSearch,
    });

    const users = data?.data ?? [];
    const total = data?.pagination.total ?? 0;
    const totalPages = data?.pagination.total_pages ?? 0;

    const handleToggleStatus = (user: User) => {
        if (!isAdmin) return;

        setPendingUser(user);
        setIsConfirmOpen(true);
    };

    const handleCloseConfirm = () => {
        if (updateUserStatusMutation.isPending) return;

        setIsConfirmOpen(false);
        setPendingUser(null);
    };

    const handleConfirmStatusChange = async () => {
        if (!isAdmin || !pendingUser) return;

        const isCurrentlyActive = pendingUser.status === "active";

        const action = isCurrentlyActive
            ? "dinonaktifkan"
            : "diaktifkan";

        try {
            await updateUserStatusMutation.mutateAsync({
                id: pendingUser.id,
                payload: {
                    status: isCurrentlyActive
                        ? "inactive"
                        : "active",
                },
            });

            showToast(
                `User berhasil ${action}.`,
                "success",
            );

            setIsConfirmOpen(false);
            setPendingUser(null);
        } catch (error) {
            console.error("Gagal mengubah status user:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            showToast(
                responseError.response?.data?.message ??
                    "Gagal mengubah status user.",
                "error",
            );
        }
    };

    const handleOpenCreateModal = () => {
        if (!isAdmin) return;

        setSelectedUser(null);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (user: User) => {
        if (!isAdmin) return;

        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedUser(null);
    };

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }).format(parsedDate);
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        User Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola akun dan hak akses pengguna StockFlow.
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah User
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Cari nama atau email user..."
                />
            </div>

            {/* User Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
                    <h2 className="font-semibold text-slate-800">
                        Daftar User
                    </h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                            <tr>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    No.
                                </th>
                                <th className="px-3 py-4 sm:px-5">
                                    User
                                </th>
                                <th className="px-3 py-4 sm:px-5">
                                    Role
                                </th>
                                <th className="px-3 py-4 sm:px-5">
                                    Status
                                </th>
                                <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                    Created At
                                </th>
                                {isAdmin && (
                                    <th className="whitespace-nowrap px-3 py-4 sm:px-5">
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={isAdmin ? 6 : 5}
                                        className="px-4 py-10 text-center text-slate-500 sm:px-6"
                                    >
                                        Loading users...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td
                                        colSpan={isAdmin ? 6 : 5}
                                        className="px-4 py-10 text-center text-red-600 sm:px-6"
                                    >
                                        Failed to load users: {error.message}
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={isAdmin ? 6 : 5}
                                        className="p-10 text-center"
                                    >
                                        <Users
                                            size={36}
                                            className="mx-auto mb-3 text-slate-300"
                                        />

                                        <p className="font-medium text-slate-700">
                                            User tidak ditemukan
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Coba gunakan kata kunci pencarian lain.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                users.map((user, index) => (
                                    <tr
                                        key={user.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-4 text-slate-500 sm:px-5">
                                            {(page - 1) * limit + index + 1}
                                        </td>

                                        <td className="max-w-xs px-3 py-4 sm:px-5">
                                            <p className="break-words font-medium text-slate-800">
                                                {user.name}
                                            </p>

                                            <p className="mt-1 break-all text-xs text-slate-500">
                                                {user.email}
                                            </p>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                                                    user.role === "admin"
                                                        ? "bg-purple-100 text-purple-700"
                                                        : user.role === "manager"
                                                            ? "bg-blue-100 text-blue-700"
                                                            : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {user.role}
                                            </span>
                                        </td>

                                        <td className="px-3 py-4 sm:px-5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                                                    user.status === "active"
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-red-100 text-red-700"
                                                }`}
                                            >
                                                {user.status}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 sm:px-5">
                                            {formatDate(user.created_at)}
                                        </td>

                                        {isAdmin && (
                                            <td className="px-3 py-4 sm:px-5">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEditModal(user)}
                                                        title="Edit user"
                                                        aria-label={`Edit ${user.name}`}
                                                        className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleStatus(user)}
                                                        disabled={updateUserStatusMutation.isPending}
                                                        title={
                                                            user.status === "active"
                                                                ? "Deactivate user"
                                                                : "Activate user"
                                                        }
                                                        aria-label={
                                                            user.status === "active"
                                                                ? `Deactivate ${user.name}`
                                                                : `Activate ${user.name}`
                                                        }
                                                        className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                                            user.status === "active"
                                                                ? "text-red-600 hover:bg-red-50"
                                                                : "text-green-600 hover:bg-green-50"
                                                        }`}
                                                    >
                                                        {user.status === "active" ? (
                                                            <UserX size={18} />
                                                        ) : (
                                                            <UserCheck size={18} />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="border-t border-slate-200">
                    <div className="px-4 pt-4 sm:px-5">
                        <p className="text-sm text-slate-500">
                            Total: {total} users
                        </p>
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={Math.max(totalPages, 1)}
                        onPageChange={setPage}
                    />
                </div>
            </div>

            {/* Confirm Status Change */}
            {isAdmin && (
                <ConfirmDialog
                    isOpen={isConfirmOpen}
                    title="Konfirmasi Perubahan Status"
                    message={
                        pendingUser
                            ? `Apakah Anda yakin ingin ${
                                pendingUser.status === "active"
                                    ? "menonaktifkan"
                                    : "mengaktifkan"
                            } user ${pendingUser.name}?`
                            : ""
                    }
                    confirmText={
                        pendingUser?.status === "active"
                            ? "Ya, Nonaktifkan"
                            : "Ya, Aktifkan"
                    }
                    isLoading={updateUserStatusMutation.isPending}
                    onConfirm={handleConfirmStatusChange}
                    onCancel={handleCloseConfirm}
                />
            )}

            {/* Create / Edit User Modal */}
            {isAdmin && isModalOpen && (
                <UserFormModal
                    user={selectedUser}
                    onClose={handleCloseModal}
                />
            )}
        </div>
    );
};

export default UsersPage;
