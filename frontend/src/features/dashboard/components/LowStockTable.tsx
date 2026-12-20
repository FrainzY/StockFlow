import { AlertTriangle } from "lucide-react";

import { useLowStockProducts } from "../hooks/useLowStockProducts";

const formatQuantity = (value: string) => {
    const number = Number(value);

    if (!Number.isFinite(number)) return "-";

    return number.toLocaleString("id-ID", {
        maximumFractionDigits: 2,
    });
};

const LowStockTable = () => {
    const {
        data,
        isPending,
        isError,
        error,
    } = useLowStockProducts();

    if (isPending) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">
                    Memuat data stok rendah...
                </p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-600">
                    Gagal mengambil data stok rendah: {error.message}
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 p-5">
                <AlertTriangle
                    size={20}
                    className="text-amber-500"
                    aria-hidden="true"
                />

                <div>
                    <h2 className="font-semibold text-slate-900">
                        Low Stock Products
                    </h2>

                    <p className="text-xs text-slate-500">
                        Products that need inventory replenishment.
                    </p>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                            <th scope="col" className="px-5 py-3 font-medium">
                                Product
                            </th>

                            <th scope="col" className="px-5 py-3 font-medium">
                                SKU
                            </th>

                            <th scope="col" className="px-5 py-3 font-medium">
                                Current Stock
                            </th>

                            <th scope="col" className="px-5 py-3 font-medium">
                                Minimum Stock
                            </th>

                            <th scope="col" className="px-5 py-3 font-medium">
                                Shortage
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                        {data.products.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-5 py-8 text-center text-slate-500"
                                >
                                    Tidak ada produk dengan stok rendah.
                                </td>
                            </tr>
                        ) : (
                            data.products.map((product) => (
                                <tr
                                    key={product.product_id}
                                    className="transition hover:bg-slate-50"
                                >
                                    <td className="px-5 py-4">
                                        <p className="font-medium text-slate-800">
                                            {product.product_name}
                                        </p>

                                        <p className="text-xs text-slate-500">
                                            {product.category_name}
                                        </p>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {product.sku}
                                    </td>

                                    <td className="px-5 py-4 text-slate-700">
                                        {formatQuantity(product.current_stock)}{" "}
                                        {product.unit_symbol}
                                    </td>

                                    <td className="px-5 py-4 text-slate-700">
                                        {formatQuantity(product.min_stock)}{" "}
                                        {product.unit_symbol}
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                                            {formatQuantity(product.shortage)}{" "}
                                            {product.unit_symbol}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default LowStockTable;
