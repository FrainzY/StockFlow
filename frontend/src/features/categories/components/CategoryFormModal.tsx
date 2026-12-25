import { useEffect, useState } from "react";
import { X } from "lucide-react";

import {
    useCreateCategory,
    useUpdateCategory,
} from "../hooks/useCategoryMutations";

import type { Category } from "../types/category.types";
import { useToast } from "../../../shared/hooks/useToast";

interface CategoryFormModalProps {
    onClose: () => void;
    category?: Category | null;
}

const CategoryFormModal = ({
    onClose,
    category,
}: CategoryFormModalProps) => {
    const { showToast } = useToast();
    const isEditMode = Boolean(category);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [validationError, setValidationError] = useState("");

    const createMutation = useCreateCategory();
    const updateMutation = useUpdateCategory();

    const isPending =
        createMutation.isPending || updateMutation.isPending;

    useEffect(() => {
        if (category) {
            setName(category.name);
            setDescription(category.description);
        } else {
            setName("");
            setDescription("");
        }

        setValidationError("");
    }, [category]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const trimmedName = name.trim();

        if (!trimmedName) {
            setValidationError("Category name is required.");
            return;
        }

        setValidationError("");

        const payload = {
            name: trimmedName,
            description: description.trim(),
        };

        try {
            if (category) {
                await updateMutation.mutateAsync({
                    id: category.id,
                    payload,
                });

                showToast(
                    "Category berhasil diperbarui.",
                    "success",
                );
            } else {
                await createMutation.mutateAsync(payload);

                showToast(
                    "Category berhasil ditambahkan.",
                    "success",
                );
            }

            onClose();
        } catch (error) {
            console.error("Gagal menyimpan category:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            const message =
                responseError.response?.data?.message ??
                (category
                    ? "Gagal memperbarui category."
                    : "Gagal menambahkan category.");

            setValidationError(message);
            showToast(message, "error");
        }
    };

    const inputClassName =
        "w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:px-4";

    const labelClassName =
        "mb-2 block text-sm font-medium text-slate-700";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="category-modal-title"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Modal Header */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <h2
                        id="category-modal-title"
                        className="text-lg font-semibold text-slate-800"
                    >
                        {isEditMode ? "Edit Category" : "Add Category"}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Tutup modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Modal Form */}
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    {/* Modal Body */}
                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
                        <div>
                            <label
                                htmlFor="category-name"
                                className={labelClassName}
                            >
                                Category Name
                            </label>

                            <input
                                id="category-name"
                                type="text"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setValidationError("");
                                }}
                                maxLength={100}
                                placeholder="Enter category name"
                                className={inputClassName}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="category-description"
                                className={labelClassName}
                            >
                                Description
                            </label>

                            <textarea
                                id="category-description"
                                rows={3}
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                                placeholder="Enter category description"
                                className={`${inputClassName} resize-none`}
                            />
                        </div>

                        {validationError && (
                            <p
                                role="alert"
                                className="text-sm text-red-600"
                            >
                                {validationError}
                            </p>
                        )}
                    </div>

                    {/* Modal Footer */}
                    <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-white p-4 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {isPending
                                ? "Saving..."
                                : isEditMode
                                    ? "Save Changes"
                                    : "Save Category"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CategoryFormModal;