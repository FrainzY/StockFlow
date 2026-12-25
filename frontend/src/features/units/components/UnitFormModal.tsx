import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { useCreateUnit, useUpdateUnit } from "../hooks/useUnitMutations";
import type { Unit } from "../types/unit.types";
import { useToast } from "../../../shared/hooks/useToast";

interface UnitFormModalProps {
    onClose: () => void;
    unit?: Unit | null;
}

const UnitFormModal = ({
    onClose,
    unit,
}: UnitFormModalProps) => {
    const { showToast } = useToast();

    const [name, setName] = useState("");
    const [symbol, setSymbol] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const createUnitMutation = useCreateUnit();
    const updateUnitMutation = useUpdateUnit();

    const isEditMode = Boolean(unit);

    const isPending =
        createUnitMutation.isPending ||
        updateUnitMutation.isPending;

    useEffect(() => {
        if (unit) {
            setName(unit.name);
            setSymbol(unit.symbol);
        } else {
            setName("");
            setSymbol("");
        }

        setErrorMessage("");
    }, [unit]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setErrorMessage("");

        if (!name.trim() || !symbol.trim()) {
            setErrorMessage("Name and symbol are required.");
            return;
        }

        const payload = {
            name: name.trim(),
            symbol: symbol.trim(),
        };

        try {
            if (unit) {
                await updateUnitMutation.mutateAsync({
                    id: unit.id,
                    payload,
                });

                showToast(
                    "Unit berhasil diperbarui.",
                    "success",
                );
            } else {
                await createUnitMutation.mutateAsync(payload);

                showToast(
                    "Unit berhasil ditambahkan.",
                    "success",
                );
            }

            onClose();
        } catch (error) {
            console.error("Gagal menyimpan unit:", error);

            const responseError = error as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            const message =
                responseError.response?.data?.message ??
                "Gagal menyimpan unit.";

            setErrorMessage(message);
            showToast(message, "error");
        }
    };

    const inputClassName =
        "w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    const labelClassName =
        "mb-2 block text-sm font-medium text-slate-700";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="unit-modal-title"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Modal Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id="unit-modal-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            {isEditMode ? "Edit Unit" : "Add Unit"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {isEditMode
                                ? "Update unit information."
                                : "Create a new unit for your inventory."}
                        </p>
                    </div>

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
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
                        <div>
                            <label
                                htmlFor="unit-name"
                                className={labelClassName}
                            >
                                Unit Name
                            </label>

                            <input
                                id="unit-name"
                                type="text"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setErrorMessage("");
                                }}
                                placeholder="Example: Kilogram"
                                className={inputClassName}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="unit-symbol"
                                className={labelClassName}
                            >
                                Symbol
                            </label>

                            <input
                                id="unit-symbol"
                                type="text"
                                value={symbol}
                                onChange={(e) => {
                                    setSymbol(e.target.value);
                                    setErrorMessage("");
                                }}
                                placeholder="Example: kg"
                                className={inputClassName}
                            />
                        </div>

                        {errorMessage && (
                            <p
                                role="alert"
                                className="text-sm text-red-600"
                            >
                                {errorMessage}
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
                                    : "Save Unit"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UnitFormModal;