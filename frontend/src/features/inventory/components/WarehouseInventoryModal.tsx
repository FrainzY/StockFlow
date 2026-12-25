import type { Inventory } from "../types/inventory.types";

interface WarehouseInventoryModalProps {
    items: Inventory[];
    isLoading: boolean;
    isError: boolean;
    onClose: () => void;
}

const WarehouseInventoryModal = ({
    items,
    isLoading,
    isError,
    onClose,
}: WarehouseInventoryModalProps) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="warehouse-detail-title"
                className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)]"
            >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                    <h2
                        id="warehouse-detail-title"
                        className="text-base font-semibold text-slate-800 sm:text-lg"
                    >
                        Detail Inventory Warehouse
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail inventory warehouse"
                        className="shrink-0 rounded-lg px-3 py-2 text-sm text-slate-500 transition hover:bg-slate-100"
                    >
                        Tutup
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                    {isLoading ? (
                        <p className="py-8 text-center text-sm text-slate-500">
                            Memuat inventory warehouse...
                        </p>
                    ) : isError ? (
                        <p className="py-8 text-center text-sm text-red-500">
                            Gagal mengambil inventory warehouse.
                        </p>
                    ) : items.length > 0 ? (
                        <div className="space-y-3">
                            {items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium text-slate-800">
                                            {item.product_name}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {item.product_sku}
                                        </p>
                                    </div>

                                    <p className="whitespace-nowrap font-semibold text-slate-700">
                                        {Number(item.quantity).toLocaleString("id-ID")}{" "}
                                        {item.unit_symbol}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-8 text-center text-sm text-slate-500">
                            Tidak ada inventory di warehouse ini.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WarehouseInventoryModal;
