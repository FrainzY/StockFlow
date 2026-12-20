import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isLoading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

const ConfirmDialog = ({
    isOpen,
    title,
    message,
    confirmText = "Ya, lanjutkan",
    cancelText = "Batal",
    isLoading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);
    const onCancelRef = useRef(onCancel);

    onCancelRef.current = onCancel;

    useEffect(() => {
        if (!isOpen) return;

        const previousActiveElement =
            document.activeElement as HTMLElement | null;

        cancelButtonRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();

                if (!isLoading) {
                    onCancelRef.current();
                }

                return;
            }

            if (event.key === "Tab") {
                const focusableElements =
                    dialogRef.current?.querySelectorAll<HTMLButtonElement>(
                        "button:not([disabled])",
                    );

                if (!focusableElements?.length) {
                    event.preventDefault();
                    return;
                }

                const firstElement = focusableElements[0];
                const lastElement =
                    focusableElements[focusableElements.length - 1];

                if (
                    event.shiftKey &&
                    document.activeElement === firstElement
                ) {
                    event.preventDefault();
                    lastElement.focus();
                } else if (
                    !event.shiftKey &&
                    document.activeElement === lastElement
                ) {
                    event.preventDefault();
                    firstElement.focus();
                }
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            previousActiveElement?.focus();
        };
    }, [isOpen, isLoading]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-description"
                aria-busy={isLoading}
                className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-start gap-4">
                    <div className="shrink-0 rounded-full bg-amber-100 p-3">
                        <AlertTriangle
                            size={24}
                            className="text-amber-600"
                            aria-hidden="true"
                        />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2
                            id="confirm-dialog-title"
                            className="text-lg font-semibold text-slate-800"
                        >
                            {title}
                        </h2>

                        <p
                            id="confirm-dialog-description"
                            className="mt-2 break-words text-sm text-slate-600"
                        >
                            {message}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isLoading}
                        className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label="Tutup dialog"
                    >
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        onClick={onCancel}
                        disabled={isLoading}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading ? "Memproses..." : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
