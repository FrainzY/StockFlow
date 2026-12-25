import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Boxes, LoaderCircle, Mail } from "lucide-react";

import { useForgotPassword } from "../hooks/useForgotPassword";

const ForgotPasswordPage = () => {
    const forgotPasswordMutation = useForgotPassword();

    const [email, setEmail] = useState("");

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (forgotPasswordMutation.isPending) return;

        forgotPasswordMutation.mutate({
            email: email.trim(),
        });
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

                {/* Forgot Password Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="mb-7">
                        <h2 className="text-xl font-semibold text-slate-900">
                            Forgot Password?
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-slate-500">
                            Enter your registered email address. If the account
                            exists, we will send instructions to reset your password.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Email Address
                            </label>

                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(event) => {
                                    setEmail(event.target.value);
                                    forgotPasswordMutation.reset();
                                }}
                                placeholder="name@company.com"
                                autoComplete="email"
                                required
                                disabled={forgotPasswordMutation.isPending}
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
                            />
                        </div>

                        {/* Success Message */}
                        {forgotPasswordMutation.isSuccess && (
                            <div
                                role="status"
                                className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm leading-relaxed text-green-700"
                            >
                                If the email is registered, password reset
                                instructions will be sent. Please check your inbox.
                            </div>
                        )}

                        {/* Error Message */}
                        {forgotPasswordMutation.isError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                            >
                                Unable to process your request. Please try again.
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={forgotPasswordMutation.isPending}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {forgotPasswordMutation.isPending ? (
                                <>
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <Mail size={18} />
                                    Send Reset Link
                                </>
                            )}
                        </button>
                    </form>

                    {/* Back to Login */}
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

export default ForgotPasswordPage;
