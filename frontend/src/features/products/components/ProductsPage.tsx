import ProductTable from "./ProductTable";
import ProductForm from "./ProductForm";

const ProductsPage = () => {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Products
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Manage products registered in StockFlow.
                </p>
            </div>

            <ProductForm />

            <ProductTable />
        </div>
    );
};

export default ProductsPage;