
import { useEffect, useState } from "react";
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-5">
                    <h2 className="text-xl font-semibold text-slate-800">
                        {isEditMode ? "Edit Unit" : "Add Unit"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        {isEditMode
                            ? "Update unit information."
                            : "Create a new unit for your inventory."}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="unit-name"
                            className="mb-1 block text-sm font-medium text-slate-700"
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            Symbol
                        </label>

                        <input
                            type="text"
                            value={symbol}
                            onChange={(e) => {
                                setName(e.target.value);
                                setErrorMessage("");
                            }}
                            placeholder="Example: kg"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {errorMessage && (
                        <p className="text-sm text-red-600">
                            {errorMessage}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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
