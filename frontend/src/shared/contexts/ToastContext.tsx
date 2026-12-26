import {
    useCallback,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    ToastContext,
    type ToastMessage,
    type ToastType,
} from "./toast-context";

interface ToastProviderProps {
    children: ReactNode;
}

const MAX_TOASTS = 5;

export const ToastProvider = ({ children }: ToastProviderProps) => {
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const nextId = useRef(1);

    const showToast = useCallback(
        (message: string, type: ToastType = "success") => {
            const id = nextId.current++;

            setToasts((prev) =>
                [
                    ...prev,
                    {
                        id,
                        message,
                        type,
                    },
                ].slice(-MAX_TOASTS),
            );
        },
        [],
    );

    const removeToast = useCallback((id: number) => {
        setToasts((prev) =>
            prev.filter((toast) => toast.id !== id),
        );
    }, []);

    return (
        <ToastContext.Provider
            value={{
                showToast,
                removeToast,
                toasts,
            }}
        >
            {children}
        </ToastContext.Provider>
    );
};
