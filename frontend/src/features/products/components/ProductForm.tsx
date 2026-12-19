import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { useCategories } from "../hooks/useCategories";
import { useUnits } from "../hooks/useUnits";
import { useCreateProduct } from "../hooks/useCreateProduct";
import { useUpdateProduct } from "../hooks/useUpdateProduct"; 
import type { Product } from "../types/product.types";

interface ProductFormProps {
    product?: Product | null;
    onCancelEdit: () => void;
}

const ProductForm = ({
    product = null,
    onCancelEdit,
}: ProductFormProps) => {
    const {
        data: categoriesResponse,
        isPending: categoriesLoading,
    } = useCategories();

    const categories = categoriesResponse?.data ?? [];

    const { data: units, isPending: unitsLoading } =
        useUnits();

    const createProductMutation = useCreateProduct();
    const updateProductMutation = useUpdateProduct();

    const [formData, setFormData] = useState({
        sku: "",
        name: "",
        description: "",
        category_id: "",
        unit_id: "",
        min_stock: "",
    });

    useEffect(() => {
        if (product) {
            setFormData({
                sku: product.sku,
                name: product.name,
                description: product.description,
                category_id: String(product.category_id),
                unit_id: String(product.unit_id),
                min_stock: product.min_stock,
            });
        }
    }, [product]);

    const handleChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
    ) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const [errors, setErrors] = useState({
        sku: "",
        name: "",
        category_id: "",
        unit_id: "",
        min_stock: "",
    });

    const validateForm = () => {
        const newErrors = {
            sku: "",
            name: "",
            category_id: "",
            unit_id: "",
            min_stock: "",
        };

        if (!formData.sku.trim()) {
            newErrors.sku = "SKU wajib diisi";
        }

        if (!formData.name.trim()) {
            newErrors.name = "Product name wajib diisi";
        }

        if (!formData.category_id) {
            newErrors.category_id = "Category wajib dipilih";
        }

        if (!formData.unit_id) {
            newErrors.unit_id = "Unit wajib dipilih";
        }

        if (formData.min_stock === "") {
            newErrors.min_stock = "Minimum stock wajib diisi";
        } else if (
            !Number.isFinite(Number(formData.min_stock)) ||
            Number(formData.min_stock) < 0
        ) {
            newErrors.min_stock = "Minimum stock harus berupa angka minimal 0";
        }

        setErrors(newErrors);

        return Object.values(newErrors).every(
            (error) => error === "",
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validateForm()) return;

        const payload = {
            sku: formData.sku.trim(),
            name: formData.name.trim(),
            description: formData.description.trim(),
            category_id: Number(formData.category_id),
            unit_id: Number(formData.unit_id),
            min_stock: Number(formData.min_stock),
        };

        if (product) {
            updateProductMutation.mutate(
                {
                    id: product.id,
                    payload,
                },
                {
                    onSuccess: () => {
                        alert("Product updated successfully!");
                        onCancelEdit();
                    },
                    onError: () => {
                        alert("Failed to update product. Please check your input.");
                    },
                },
            );

            return;
        }

        createProductMutation.mutate(
            payload,
            {
                onSuccess: () => {
                    alert("Product created successfully!");
                    onCancelEdit();
                },
                onError: () => {
                    alert("Failed to create product. Please check your input.");
                },
            },
        );
    };

    
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-xl">
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            {product ? "Edit Product" : "Add New Product"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {product
                                ? "Perbarui informasi produk."
                                : "Tambahkan produk baru ke StockFlow."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onCancelEdit}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        aria-label="Tutup modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Modal Body */}
                <form
                    onSubmit={handleSubmit}
                    className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
                >
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                SKU
                            </label>

                            <input
                                name="sku"
                                value={formData.sku}
                                onChange={handleChange}
                                placeholder="Contoh: ELEC-002"
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />

                            {errors.sku && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.sku}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Product Name
                            </label>

                            <input
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter product name"
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />

                            {errors.name && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.name}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={3}
                                placeholder="Enter product description"
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Category
                            </label>

                            <select
                                name="category_id"
                                value={formData.category_id}
                                onChange={handleChange}
                                disabled={categoriesLoading}
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select category</option>

                                {categories
                                    .filter((category) => category.is_active)
                                    .map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                            </select>

                            {errors.category_id && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.category_id}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Unit
                            </label>

                            <select
                                name="unit_id"
                                value={formData.unit_id}
                                onChange={handleChange}
                                disabled={unitsLoading}
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="">Select unit</option>

                                {units
                                    ?.filter((unit) => unit.is_active)
                                    .map((unit) => (
                                        <option
                                            key={unit.id}
                                            value={unit.id}
                                        >
                                            {unit.name} ({unit.symbol})
                                        </option>
                                    ))}
                            </select>

                            {errors.unit_id && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.unit_id}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Minimum Stock
                            </label>

                            <input
                                type="number"
                                name="min_stock"
                                min="0"
                                step="0.01"
                                value={formData.min_stock}
                                onChange={handleChange}
                                placeholder="0.00"
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />

                            {errors.min_stock && (
                                <p className="mt-1 text-sm text-red-500">
                                    {errors.min_stock}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Modal Footer */}
                    <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
                        <button
                            type="button"
                            onClick={onCancelEdit}
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={
                                createProductMutation.isPending ||
                                updateProductMutation.isPending
                            }
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {createProductMutation.isPending ||
                            updateProductMutation.isPending
                                ? "Saving..."
                                : product
                                    ? "Update Product"
                                    : "Save Product"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductForm;