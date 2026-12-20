import {
    createContext,
    useCallback,
    useRef,
    useState,
} from "react";

import type { ReactNode } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
    id: number;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
    removeToast: (id: number) => void;
    toasts: ToastMessage[];
}

export const ToastContext = createContext<ToastContextType | undefined>(
    undefined,
);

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

            setToasts((prev) => [
                ...prev,
                {
                    id,
                    message,
                    type,
                },
            ].slice(-MAX_TOASTS));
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
