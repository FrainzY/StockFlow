import { useEffect } from "react";
import {
    CheckCircle,
    CircleAlert,
    Info,
    TriangleAlert,
    X,
} from "lucide-react";

import type { ToastMessage } from "../contexts/toast-context";

interface ToastProps {
    toast: ToastMessage;
    onClose: (id: number) => void;
}

const toastStyles = {
    success: {
        icon: CheckCircle,
        container: "border-green-200 bg-green-50",
        iconColor: "text-green-600",
        textColor: "text-green-800",
    },
    error: {
        icon: CircleAlert,
        container: "border-red-200 bg-red-50",
        iconColor: "text-red-600",
        textColor: "text-red-800",
    },
    warning: {
        icon: TriangleAlert,
        container: "border-amber-200 bg-amber-50",
        iconColor: "text-amber-600",
        textColor: "text-amber-800",
    },
    info: {
        icon: Info,
        container: "border-blue-200 bg-blue-50",
        iconColor: "text-blue-600",
        textColor: "text-blue-800",
    },
};

const Toast = ({ toast, onClose }: ToastProps) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose(toast.id);
        }, 3000);

        return () => clearTimeout(timer);
    }, [toast.id, onClose]);

    const style = toastStyles[toast.type];
    const Icon = style.icon;

    return (
        <div
            role={toast.type === "error" ? "alert" : "status"}
            aria-live={toast.type === "error" ? "assertive" : "polite"}
            className={`flex w-full animate-in fade-in slide-in-from-right-4 items-start gap-3 rounded-lg border p-4 shadow-lg ${style.container}`}
        >
            <Icon
                size={20}
                className={`mt-0.5 shrink-0 ${style.iconColor}`}
                aria-hidden="true"
            />

            <p className={`min-w-0 flex-1 break-words text-sm font-medium ${style.textColor}`}>
                {toast.message}
            </p>

            <button
                type="button"
                onClick={() => onClose(toast.id)}
                className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-black/5 hover:text-slate-700"
                aria-label="Tutup notifikasi"
            >
                <X size={16} aria-hidden="true" />
            </button>
        </div>
    );
};

export default Toast;
