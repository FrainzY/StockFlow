import { useToast } from "../hooks/useToast";
import Toast from "./Toast";

const ToastContainer = () => {
    const { toasts, removeToast } = useToast();

    if (toasts.length === 0) {
        return null;
    }

    return (
        <div
            aria-label="Notifikasi"
            className="pointer-events-none fixed inset-x-0 top-5 z-[100] flex flex-col items-end gap-3 px-4 sm:right-5 sm:left-auto sm:w-full sm:max-w-sm sm:px-0"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className="pointer-events-auto w-full"
                >
                    <Toast
                        toast={toast}
                        onClose={removeToast}
                    />
                </div>
            ))}
        </div>
    );
};

export default ToastContainer;
