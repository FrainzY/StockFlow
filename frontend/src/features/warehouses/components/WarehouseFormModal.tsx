import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { useWarehouseMutations } from "../hooks/useWarehouseMutations";

import type {
    Warehouse,
    CreateWarehouseRequest,
} from "../types/warehouse.types";
import { useToast } from "../../../shared/hooks/useToast";

interface WarehouseFormModalProps {
    warehouse: Warehouse | null;
    onClose: () => void;
}

const WarehouseFormModal = ({
    warehouse,
    onClose,
}: WarehouseFormModalProps) => {
    const { showToast } = useToast();
    const isEdit = Boolean(warehouse);

    const [formData, setFormData] = useState<CreateWarehouseRequest>({
        code: "",
        name: "",
        location: "",
    });

    const [error, setError] = useState("");

    const {
        createWarehouse,
        updateWarehouse,
    } = useWarehouseMutations();

    useEffect(() => {
        if (warehouse) {
            setFormData({
                code: warehouse.code,
                name: warehouse.name,
                location: warehouse.location,
            });
        }
    }, [warehouse]);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setError("");
    };

    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
    ) => {
        e.preventDefault();
        setError("");

        try {
            if (warehouse) {
                await updateWarehouse.mutateAsync({
                    id: warehouse.id,
                    data: formData,
                });

                showToast(
                    "Warehouse berhasil diperbarui.",
                    "success",
                );
            } else {
                await createWarehouse.mutateAsync(formData);

                showToast(
                    "Warehouse berhasil ditambahkan.",
                    "success",
                );
            }

            onClose();
        } catch (err) {
            console.error("Gagal menyimpan warehouse:", err);

            const message = (
                err as {
                    response?: {
                        data?: {
                            message?: string;
                        };
                    };
                }
            ).response?.data?.message;

            const errorMessage =
                message ??
                "Gagal menyimpan warehouse. Silakan periksa data dan coba lagi.";

            showToast(errorMessage, "error");
            setError(errorMessage);
        }
    };

    const isPending =
        createWarehouse.isPending || updateWarehouse.isPending;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="warehouse-modal-title"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
                    <h2
                        id="warehouse-modal-title"
                        className="text-lg font-semibold text-slate-800"
                    >
                        {isEdit ? "Edit Warehouse" : "Tambah Warehouse"}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        aria-label="Tutup form warehouse"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
                        <div>
                            <label
                                htmlFor="code"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Kode Warehouse
                            </label>

                            <input
                                id="code"
                                name="code"
                                type="text"
                                value={formData.code}
                                onChange={handleChange}
                                placeholder="Contoh: WH-JKT"
                                required
                                maxLength={20}
                                className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="name"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Nama Warehouse
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Contoh: Jakarta Distribution Center"
                                required
                                maxLength={100}
                                className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="location"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Lokasi
                            </label>

                            <input
                                id="location"
                                name="location"
                                type="text"
                                value={formData.location}
                                onChange={handleChange}
                                placeholder="Contoh: Jakarta Timur"
                                maxLength={255}
                                className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                            >
                                {error}
                            </p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 p-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={isPending}
                            className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {isPending
                                ? "Menyimpan..."
                                : isEdit
                                    ? "Simpan Perubahan"
                                    : "Tambah Warehouse"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default WarehouseFormModal;
