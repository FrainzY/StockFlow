
import { useEffect, useState } from "react";

import {
    useCreateCategory,
    useUpdateCategory,
} from "../hooks/useCategoryMutations";

import type { Category } from "../types/category.types";

interface CategoryFormModalProps {
    onClose: () => void;
    category?: Category | null;
}

const CategoryFormModal = ({
    onClose,
    category,
}: CategoryFormModalProps) => {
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
    }, [category]);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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

        if (category) {
            updateMutation.mutate(
                {
                    id: category.id,
                    payload,
                },
                {
                    onSuccess: onClose,
                    onError: (error) => {
                        const responseError = error as {
                            response?: {
                                data?: {
                                    message?: string;
                                };
                            };
                        };

                        setValidationError(
                            responseError.response?.data?.message ??
                            "Failed to update category."
                        );
                    },
                }
            );
        } else {
            createMutation.mutate(payload, {
                onSuccess: onClose,
                onError: (error) => {
                    const responseError = error as {
                        response?: {
                            data?: {
                                message?: string;
                            };
                        };
                    };

                    setValidationError(
                        responseError.response?.data?.message ??
                        "Failed to create category."
                    );
                },
            });
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h2 className="text-lg font-semibold text-slate-800">
                        {isEditMode ? "Edit Category" : "Add Category"}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="text-2xl text-slate-400 hover:text-slate-700"
                    >
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 p-6">
                    <div>
                        <label
                            htmlFor="name"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Category Name
                        </label>

                        <input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setValidationError("");
                            }}
                            maxLength={100}
                            placeholder="Enter category name"
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="description"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Description
                        </label>

                        <textarea
                            id="description"
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Enter category description"
                            className="w-full resize-none rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {validationError && (
                        <p className="text-sm text-red-600">
                            {validationError}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
