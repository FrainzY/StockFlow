import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    Boxes,
    KeyRound,
    LoaderCircle,
    Lock,
} from "lucide-react";

import { useResetPassword } from "../hooks/useResetPassword";

const ResetPasswordPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const resetPasswordMutation = useResetPassword();

    const token = searchParams.get("token") ?? "";

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [validationError, setValidationError] = useState("");

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (resetPasswordMutation.isPending) return;

        setValidationError("");

        if (!token) {
            setValidationError(
                "Invalid reset link. Please request a new password reset link.",
            );
            return;
        }

        if (password.length < 8) {
            setValidationError(
                "Password must contain at least 8 characters.",
            );
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            setValidationError(
                "Password must not exceed 72 bytes.",
            );
            return;
        }

        if (password !== confirmPassword) {
            setValidationError("Passwords do not match.");
            return;
        }

        resetPasswordMutation.mutate(
            {
                token,
                new_password: password,
            },
            {
                onSuccess: () => {
                    navigate("/login", {
                        replace: true,
                        state: {
                            message: "Password successfully reset. Please sign in with your new password.",
                        },
                    });
                },
            },
        );
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
            <div className="w-full max-w-md">

                {/* Brand */}
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-200">
                        <Boxes size={32} strokeWidth={1.8} />
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                        StockFlow
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Inventory Management System
                    </p>
                </div>

                {/* Reset Password Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="mb-7">
                        <h2 className="text-xl font-semibold text-slate-900">
                            Reset Password
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                            Enter your new password below to regain access
                            to your StockFlow account.
                        </p>
                    </div>

                    {!token ? (
                        <div className="space-y-5">
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-600"
                            >
                                Invalid reset link. The token is missing.
                                Please request a new reset link.
                            </div>

                            <Link
                                to="/forgot-password"
                                className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                            >
                                Request New Reset Link
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">

                            {/* New Password */}
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    New Password
                                </label>

                                <div className="relative">
                                    <Lock
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        type="password"
                                        value={password}
                                        onChange={(event) => {
                                            setPassword(event.target.value);
                                            setValidationError("");
                                            resetPasswordMutation.reset();
                                        }}
                                        placeholder="Enter new password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                        disabled={resetPasswordMutation.isPending}
                                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                                    />
                                </div>

                                <p className="mt-2 text-xs text-slate-400">
                                    Minimum 8 characters, maximum 72 bytes.
                                </p>
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label
                                    htmlFor="confirmPassword"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Confirm New Password
                                </label>

                                <div className="relative">
                                    <KeyRound
                                        size={18}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="confirmPassword"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(event) => {
                                            setConfirmPassword(event.target.value);
                                            setValidationError("");
                                            resetPasswordMutation.reset();
                                        }}
                                        placeholder="Confirm new password"
                                        autoComplete="new-password"
                                        required
                                        disabled={resetPasswordMutation.isPending}
                                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                                    />
                                </div>
                            </div>

                            {/* Validation Error */}
                            {(validationError || resetPasswordMutation.isError) && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-600"
                                >
                                    {validationError ||
                                        "Unable to reset password. The link may be invalid or expired. Please request a new one."}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={resetPasswordMutation.isPending}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {resetPasswordMutation.isPending ? (
                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                        Resetting Password...
                                    </>
                                ) : (
                                    <>
                                        <KeyRound size={18} />
                                        Reset Password
                                    </>
                                )}
                            </button>
                        </form>
                    )}

                    <div className="mt-6 border-t border-slate-100 pt-5">
                        <Link
                            to="/login"
                            className="flex items-center justify-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-600"
                        >
                            <ArrowLeft size={16} />
                            Back to Login
                        </Link>
                    </div>
                </div>

                {/* Footer */}
                <p className="mt-8 text-center text-xs text-slate-400">
                    StockFlow Inventory Management System
                </p>

            </div>
        </main>
    );
};

export default ResetPasswordPage;
