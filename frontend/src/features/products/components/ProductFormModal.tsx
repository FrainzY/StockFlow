import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { useCategories } from "../../categories/hooks/useCategories";
import { useUnits } from "../../units/hooks/useUnits";

import { useCreateProduct } from "../hooks/useCreateProduct";
import { useUpdateProduct } from "../hooks/useUpdateProduct";

import type { Product } from "../types/product.types";
import { useToast } from "../../../shared/hooks/useToast";

interface ProductFormProps {
    product?: Product | null;
    onCancelEdit: () => void;
}

const ProductFormModal = ({
    product = null,
    onCancelEdit,
}: ProductFormProps) => {
    const { showToast } = useToast();

    const {
        data: categoriesResponse,
        isPending: categoriesLoading,
    } = useCategories({
        page: 1,
        limit: 100,
        search: "",
    });

    const categories = categoriesResponse?.data ?? [];

    const {
        data: unitsResponse,
        isPending: unitsLoading,
    } = useUnits({
        page: 1,
        limit: 100,
    });

    const units = unitsResponse?.data ?? [];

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

    const [errors, setErrors] = useState({
        sku: "",
        name: "",
        category_id: "",
        unit_id: "",
        min_stock: "",
    });

    const isPending =
        createProductMutation.isPending ||
        updateProductMutation.isPending;

    useEffect(() => {
        if (product) {
            setFormData({
                sku: product.sku,
                name: product.name,
                description: product.description,
                category_id: String(product.category_id),
                unit_id: String(product.unit_id),
                min_stock: String(product.min_stock),
            });
        } else {
            setFormData({
                sku: "",
                name: "",
                description: "",
                category_id: "",
                unit_id: "",
                min_stock: "",
            });
        }

        setErrors({
            sku: "",
            name: "",
            category_id: "",
            unit_id: "",
            min_stock: "",
        });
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

        setErrors((prev) => {
            if (name in prev) {
                return {
                    ...prev,
                    [name]: "",
                };
            }

            return prev;
        });
    };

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
            newErrors.min_stock =
                "Minimum stock harus berupa angka minimal 0";
        } else if (
            !/^\d+(\.\d{1,2})?$/.test(formData.min_stock)
        ) {
            newErrors.min_stock =
                "Maksimal 2 angka di belakang koma";
        }

        setErrors(newErrors);

        return Object.values(newErrors).every(
            (error) => error === "",
        );
    };

    const getErrorMessage = (error: unknown) => {
        const responseError = error as {
            response?: {
                data?: {
                    message?: string;
                };
            };
        };

        return (
            responseError.response?.data?.message ??
            "Gagal menyimpan produk. Silakan periksa data dan coba lagi."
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
                        showToast(
                            "Product updated successfully!",
                            "success",
                        );
                        onCancelEdit();
                    },
                    onError: (error) => {
                        showToast(getErrorMessage(error), "error");
                    },
                },
            );

            return;
        }

        createProductMutation.mutate(payload, {
            onSuccess: () => {
                showToast(
                    "Product created successfully!",
                    "success",
                );
                onCancelEdit();
            },
            onError: (error) => {
                showToast(getErrorMessage(error), "error");
            },
        });
    };

    const inputClassName =
        "w-full min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500";

    const labelClassName =
        "mb-2 block text-sm font-medium text-slate-700";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-modal-title"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Modal Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="product-modal-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            {product ? "Edit Product" : "Add New Product"}
                        </h2>

                        <p
                            id="product-modal-description"
                            className="mt-1 text-sm text-slate-500"
                        >
                            {product
                                ? "Perbarui informasi produk."
                                : "Tambahkan produk baru ke StockFlow."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onCancelEdit}
                        disabled={isPending}
                        className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Tutup modal"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                {/* Modal Form */}
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    {/* Modal Body */}
                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="product-sku"
                                    className={labelClassName}
                                >
                                    SKU
                                </label>

                                <input
                                    id="product-sku"
                                    name="sku"
                                    value={formData.sku}
                                    onChange={handleChange}
                                    placeholder="Contoh: ELEC-002"
                                    className={inputClassName}
                                />

                                {errors.sku && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {errors.sku}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="product-name"
                                    className={labelClassName}
                                >
                                    Product Name
                                </label>

                                <input
                                    id="product-name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter product name"
                                    className={inputClassName}
                                />

                                {errors.name && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-2">
                                <label
                                    htmlFor="product-description"
                                    className={labelClassName}
                                >
                                    Description
                                </label>

                                <textarea
                                    id="product-description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows={3}
                                    placeholder="Enter product description"
                                    className={inputClassName}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="product-category"
                                    className={labelClassName}
                                >
                                    Category
                                </label>

                                <select
                                    id="product-category"
                                    name="category_id"
                                    value={formData.category_id}
                                    onChange={handleChange}
                                    disabled={categoriesLoading}
                                    className={inputClassName}
                                >
                                    <option value="">
                                        Select category
                                    </option>

                                    {categories
                                        .filter(
                                            (category) => category.is_active,
                                        )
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
                                <label
                                    htmlFor="product-unit"
                                    className={labelClassName}
                                >
                                    Unit
                                </label>

                                <select
                                    id="product-unit"
                                    name="unit_id"
                                    value={formData.unit_id}
                                    onChange={handleChange}
                                    disabled={unitsLoading}
                                    className={inputClassName}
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
                                <label
                                    htmlFor="product-min-stock"
                                    className={labelClassName}
                                >
                                    Minimum Stock
                                </label>

                                <input
                                    id="product-min-stock"
                                    type="number"
                                    name="min_stock"
                                    min="0"
                                    step="0.01"
                                    value={formData.min_stock}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    className={inputClassName}
                                />

                                {errors.min_stock && (
                                    <p className="mt-1 text-sm text-red-500">
                                        {errors.min_stock}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Modal Footer */}
                    <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
                        <button
                            type="button"
                            onClick={onCancelEdit}
                            disabled={isPending}
                            className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {isPending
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

export default ProductFormModal;