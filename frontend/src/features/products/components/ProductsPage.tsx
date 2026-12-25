import { useState } from "react";
import { Plus } from "lucide-react";

import type { Product } from "../types/product.types";

import ProductTable from "./ProductTable";
import { getPermissions } from "../../../lib/permissions";
import { useAuth } from "../../auth/context/auth.context";
import ProductFormModal from "./ProductFormModal";

const ProductsPage = () => {
    const { session } = useAuth();

    const canManageMasterData = session
        ? getPermissions(session.user.role).canManageMasterData
        : false;

    const [selectedProduct, setSelectedProduct] =
        useState<Product | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleAdd = () => {
        setSelectedProduct(null);
        setIsModalOpen(true);
    };

    const handleEdit = (product: Product) => {
        setSelectedProduct(product);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedProduct(null);
    };

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">
                        Product Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Kelola data produk yang terdaftar di StockFlow.
                    </p>
                </div>

                {canManageMasterData && (
                    <button
                        type="button"
                        onClick={handleAdd}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                        <Plus size={18} />
                        Tambah Produk
                    </button>
                )}
            </div>

            {/* Product Table */}
            <ProductTable onEdit={handleEdit} />

            {/* Product Form Modal */}
            {isModalOpen && (
                <ProductFormModal
                    key={selectedProduct?.id ?? "new"}
                    product={selectedProduct}
                    onCancelEdit={handleCloseModal}
                />
            )}
        </div>
    );
};

export default ProductsPage;
