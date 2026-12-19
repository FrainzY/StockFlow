
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";

import LoginPage from "./features/auth/components/LoginPage";
import DashboardPage from "./features/dashboard/components/DashboardPage";
import ProductsPage from "./features/products/components/ProductsPage";
import CategoriesPage from "./features/categories/pages/CategoriesPage";

import MainLayout from "./components/layout/MainLayout";
import UnitsPage from "./features/units/pages/UnitsPage";
import WarehousesPage from "./features/warehouses/pages/WarehousesPage";
import InventoryPage from "./features/inventory/pages/InventoryPage";
import TransactionsPage from "./features/stock-transactions/pages/TransactionsPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default Route */}
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* Public Route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route
              path="/dashboard"
              element={<DashboardPage />}
            />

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
          </Route>
        </Route>

        {/* Not Found */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
