import { useState } from "react";

import { useCategories } from "../hooks/useCategories";
import { useUnits } from "../hooks/useUnits";
import { useCreateProduct } from "../hooks/useCreateProduct";

const ProductForm = () => {
    const { data: categories, isPending: categoriesLoading } =
        useCategories();

    const { data: units, isPending: unitsLoading } =
        useUnits();

    const createProductMutation = useCreateProduct();

    const [formData, setFormData] = useState({
        sku: "",
        name: "",
        description: "",
        category_id: "",
        unit_id: "",
        min_stock: "",
    });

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

        if (!validateForm()) {
            return;
        }

        createProductMutation.mutate(
            {
                sku: formData.sku.trim(),
                name: formData.name.trim(),
                description: formData.description.trim(),
                category_id: Number(formData.category_id),
                unit_id: Number(formData.unit_id),
                min_stock: Number(formData.min_stock),
            },
            {
                onSuccess: () => {
                    alert("Product created successfully!");

                    setFormData({
                        sku: "",
                        name: "",
                        description: "",
                        category_id: "",
                        unit_id: "",
                        min_stock: "",
                    });
                },
                onError: () => {
                    alert("Failed to create product. Please check your input.");
                },
            },
        );
    };

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-6 text-lg font-semibold text-slate-900">
                Add New Product
            </h2>

            <form 
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-5 md:grid-cols-2"
            >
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
                            ?.filter((category) => category.is_active)
                            .map((category) => (
                                <option key={category.id} value={category.id}>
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
                                <option key={unit.id} value={unit.id}>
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

                <div className="flex items-end">
                    <button
                        type="submit"
                        disabled={createProductMutation.isPending}
                        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {createProductMutation.isPending
                            ? "Saving..."
                            : "Save Product"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ProductForm;