import {
    lazy,
    Suspense,
} from "react";

import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
} from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";
import MainLayout from "./components/layout/MainLayout";

// Lazy-loaded pages
const LoginPage = lazy(
    () => import("./features/auth/components/LoginPage")
);

const ForgotPasswordPage = lazy(
    () => import("./features/auth/components/ForgotPasswordPage")
);

const ResetPasswordPage = lazy(
    () => import("./features/auth/components/ResetPasswordPage")
);

const DashboardPage = lazy(
    () => import("./features/dashboard/components/DashboardPage")
);

const ProductsPage = lazy(
    () => import("./features/products/components/ProductsPage")
);

const CategoriesPage = lazy(
    () => import("./features/categories/pages/CategoriesPage")
);

const UnitsPage = lazy(
    () => import("./features/units/pages/UnitsPage")
);

const WarehousesPage = lazy(
    () => import("./features/warehouses/pages/WarehousesPage")
);

const InventoryPage = lazy(
    () => import("./features/inventory/pages/InventoryPage")
);

const TransactionsPage = lazy(
    () => import("./features/stock-transactions/pages/TransactionsPage")
);

const StockInPage = lazy(
    () => import("./features/stock-in/pages/StockInPage")
);

const StockOutPage = lazy(
    () => import("./features/stock-out/pages/StockOutPage")
);

const StockAdjustmentsPage = lazy(
    () => import("./features/stock-adjustments/pages/StockAdjustmentsPage")
);

const StockTransfersPage = lazy(
    () => import("./features/stock-transfers/pages/StockTransfersPage")
);

const UsersPage = lazy(
    () => import("./features/users/components/UsersPage")
);

function App() {
    return (
        <BrowserRouter>
            <Suspense
                fallback={
                    <div className="flex min-h-screen items-center justify-center bg-slate-50">
                        <p className="text-sm text-slate-500">
                            Loading page...
                        </p>
                    </div>
                }
            >
                <Routes>
                    {/* Default Route */}
                    <Route
                        path="/"
                        element={<Navigate to="/dashboard" replace />}
                    />

                    {/* Public Route */}
                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/forgot-password"
                        element={<ForgotPasswordPage />}
                    />

                    <Route
                        path="/reset-password"
                        element={<ResetPasswordPage />}
                    />

                    {/* Protected Routes */}
                    <Route element={<ProtectedRoute />}>
                        <Route element={<MainLayout />}>
                            <Route
                                path="/dashboard"
                                element={<DashboardPage />}
                            />

                            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                                <Route
                                    path="/users"
                                    element={<UsersPage />}
                                />
                            </Route>

                            <Route
                                path="/products"
                                element={<ProductsPage />}
                            />

                            <Route
                                path="/categories"
                                element={<CategoriesPage />}
                            />

                            <Route
                                path="/units"
                                element={<UnitsPage />}
                            />

                            <Route
                                path="/warehouses"
                                element={<WarehousesPage />}
                            />

                            <Route
                                path="/inventory"
                                element={<InventoryPage />}
                            />

                            <Route
                                path="/transactions"
                                element={<TransactionsPage />}
                            />

                            <Route
                                path="/stock-in"
                                element={<StockInPage />}
                            />

                            <Route
                                path="/stock-out"
                                element={<StockOutPage />}
                            />

                            <Route
                                path="/stock-adjustments"
                                element={<StockAdjustmentsPage />}
                            />

                            <Route
                                path="/stock-transfers"
                                element={<StockTransfersPage />}
                            />
                        </Route>
                    </Route>

                    {/* Not Found */}
                    <Route
                        path="*"
                        element={<Navigate to="/dashboard" replace />}
                    />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}

export default App;
