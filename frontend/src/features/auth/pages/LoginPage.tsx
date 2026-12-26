import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Boxes, LoaderCircle, LogIn } from "lucide-react";

import { useLogin } from "../hooks/useLogin";
import { useAuth } from "../context/auth.context";

const LoginPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const loginMutation = useLogin();
    const { setSession } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const from = location.state?.from?.pathname ?? "/dashboard";

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (loginMutation.isPending) return;

        loginMutation.mutate(
            {
                email: email.trim(),
                password,
            },
            {
                onSuccess: (data) => {
                    setSession(data);
                    navigate(from, { replace: true });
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

                {/* Login Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="mb-7">
                        <h2 className="text-xl font-semibold text-slate-900">
                            Welcome Back
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Sign in to access your StockFlow dashboard.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Email */}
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
                                    loginMutation.reset();
                                }}
                                placeholder="name@company.com"
                                autoComplete="username"
                                required
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label
                                htmlFor="password"
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Password
                            </label>

                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);
                                    loginMutation.reset();
                                }}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        {/* Forgot Password */}
                        <div className="flex justify-end -mt-2">
                            <Link
                                to="/forgot-password"
                                className="text-sm font-medium text-blue-600 transition hover:text-blue-700"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        {/* Error Message */}
                        {loginMutation.isError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                            >
                                Login failed. Please check your email and password.
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loginMutation.isPending}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loginMutation.isPending ? (
                                <>
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    <LogIn size={18} />
                                    Sign In
                                </>
                            )}
                        </button>
                    </form>
                </div>

                {/* Footer */}
                <p className="mt-8 text-center text-xs text-slate-400">
                    StockFlow Inventory Management System
                </p>
            </div>
        </main>
    );
};

export default LoginPage;
