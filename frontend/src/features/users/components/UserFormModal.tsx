import { useEffect, useState } from "react";
import { X } from "lucide-react";

import {
    useCreateUser,
    useUpdateUser,
} from "../hooks/useUserMutations";

import type {
    User,
    UserRole,
    UserStatus,
} from "../types/user.types";

import { useToast } from "../../../shared/hooks/useToast";

interface UserFormModalProps {
    onClose: () => void;
    user?: User | null;
}

const UserFormModal = ({
    onClose,
    user,
}: UserFormModalProps) => {
    const { showToast } = useToast();
    const isEditMode = Boolean(user);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<UserRole>("staff");
    const [status, setStatus] = useState<UserStatus>("active");
    const [validationError, setValidationError] = useState("");

    const createMutation = useCreateUser();
    const updateMutation = useUpdateUser();

    const isPending =
        createMutation.isPending || updateMutation.isPending;

    useEffect(() => {
        if (user) {
            setName(user.name);
            setEmail(user.email);
            setRole(user.role);
            setStatus(user.status);
            setPassword("");
        } else {
            setName("");
            setEmail("");
            setPassword("");
            setRole("staff");
            setStatus("active");
        }

        setValidationError("");
    }, [user]);

    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
    ) => {
        e.preventDefault();

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        if (!trimmedName) {
            setValidationError("Nama wajib diisi.");
            return;
        }

        if (trimmedName.length > 100) {
            setValidationError("Nama maksimal 100 karakter.");
            return;
        }

        if (!trimmedEmail || trimmedEmail.length > 150) {
            setValidationError("Email wajib diisi dan maksimal 150 karakter.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setValidationError("Format email tidak valid.");
            return;
        }

        if (!user && (password.length < 8 || password.length > 72)) {
            setValidationError(
                "Password harus terdiri dari 8 sampai 72 karakter.",
            );
            return;
        }

        setValidationError("");

        try {
            if (user) {
                await updateMutation.mutateAsync({
                    id: user.id,
                    payload: {
                        name: trimmedName,
                        email: trimmedEmail,
                        role,
                    },
                });

                showToast(
                    "User berhasil diperbarui.",
                    "success",
                );
            } else {
                await createMutation.mutateAsync({
                    name: trimmedName,
                    email: trimmedEmail,
                    password,
                    role,
                    status,
                });

                showToast(
                    "User berhasil ditambahkan.",
                    "success",
                );
            }

            onClose();
        } catch (error) {
            console.error("Gagal menyimpan user:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            const message =
                responseError.response?.data?.message ??
                (user
                    ? "Gagal memperbarui user."
                    : "Gagal menambahkan user.");

            setValidationError(message);
            showToast(message, "error");
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="user-form-title"
                aria-describedby="user-form-description"
                aria-busy={isPending}
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="user-form-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            {isEditMode ? "Edit User" : "Add User"}
                        </h2>

                        <p
                            id="user-form-description"
                            className="mt-1 text-xs text-slate-500"
                        >
                            {isEditMode
                                ? "Perbarui informasi dan role pengguna."
                                : "Tambahkan akun pengguna baru ke StockFlow."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form Content */}
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
                        {/* Name */}
                        <div>
                            <label
                                htmlFor="user-name"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Full Name
                            </label>

                            <input
                                id="user-name"
                                type="text"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setValidationError("");
                                }}
                                maxLength={100}
                                required
                                placeholder="Enter full name"
                                className="w-full min-w-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        {/* Email */}
                        <div>
                            <label
                                htmlFor="user-email"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Email Address
                            </label>

                            <input
                                id="user-email"
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setValidationError("");
                                }}
                                maxLength={150}
                                required
                                placeholder="Enter email address"
                                className="w-full min-w-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        {/* Password */}
                        {!isEditMode && (
                            <div>
                                <label
                                    htmlFor="user-password"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Password
                                </label>

                                <input
                                    id="user-password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setValidationError("");
                                    }}
                                    minLength={8}
                                    maxLength={72}
                                    required
                                    placeholder="Minimum 8 characters"
                                    className="w-full min-w-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />

                                <p className="mt-1 text-xs text-slate-500">
                                    Password harus terdiri dari 8 sampai 72 byte.
                                </p>
                            </div>
                        )}

                        {/* Role */}
                        <div>
                            <label
                                htmlFor="user-role"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Role
                            </label>

                            <select
                                id="user-role"
                                value={role}
                                onChange={(e) =>
                                    setRole(e.target.value as UserRole)
                                }
                                className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="staff">Staff</option>
                                <option value="manager">Manager</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>

                        {/* Status */}
                        {!isEditMode && (
                            <div>
                                <label
                                    htmlFor="user-status"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Status
                                </label>

                                <select
                                    id="user-status"
                                    value={status}
                                    onChange={(e) =>
                                        setStatus(e.target.value as UserStatus)
                                    }
                                    className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>
                        )}

                        {/* Validation Error */}
                        {validationError && (
                            <p
                                role="alert"
                                className="break-words text-sm text-red-600"
                            >
                                {validationError}
                            </p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 p-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {isPending
                                ? "Saving..."
                                : isEditMode
                                    ? "Save Changes"
                                    : "Save User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UserFormModal;
