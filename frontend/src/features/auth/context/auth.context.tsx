import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import type {
    LoginResponse,
    User,
} from "../types/auth.types";

import { logout as logoutService } from "../services/auth.service";

interface AuthSession {
    accessToken: string;
    refreshToken: string;
    user: User;
}

interface AuthContextValue {
    session: AuthSession | null;
    isAuthenticated: boolean;
    setSession: (data: LoginResponse) => void;
    logout: () => Promise<void>;
}

interface AuthProviderProps {
    children: ReactNode;
}

const AUTH_STORAGE_KEY = "stockflow_auth";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const removeStoredSession = (): void => {
    try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (error) {
        console.error("Gagal menghapus session dari storage:", error);
    }
};

const isValidStoredSession = (
    value: unknown,
): value is AuthSession => {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const session = value as Record<string, unknown>;

    return (
        typeof session.accessToken === "string" &&
        session.accessToken.trim().length > 0 &&
        typeof session.refreshToken === "string" &&
        session.refreshToken.trim().length > 0 &&
        typeof session.user === "object" &&
        session.user !== null
    );
};

const getStoredSession = (): AuthSession | null => {
    try {
        const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

        if (!storedSession) {
            return null;
        }

        const parsedSession: unknown = JSON.parse(storedSession);

        if (!isValidStoredSession(parsedSession)) {
            removeStoredSession();
            return null;
        }

        return parsedSession;
    } catch {
        removeStoredSession();
        return null;
    }
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [session, setSessionState] = useState<AuthSession | null>(
        getStoredSession,
    );

    useEffect(() => {
        const handleSessionExpired = () => {
            removeStoredSession();
            setSessionState(null);
        };

        window.addEventListener(
            "stockflow:session-expired",
            handleSessionExpired,
        );

        return () => {
            window.removeEventListener(
                "stockflow:session-expired",
                handleSessionExpired,
            );
        };
    }, []);

    const setSession = useCallback((data: LoginResponse) => {
        const newSession: AuthSession = {
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            user: data.user,
        };

        localStorage.setItem(
            AUTH_STORAGE_KEY,
            JSON.stringify(newSession),
        );

        setSessionState(newSession);
    }, []);

    const logout = useCallback(async () => {
        const currentSession = session;

        // Langsung akhiri session di sisi frontend.
        removeStoredSession();
        setSessionState(null);

        // Setelah itu, cabut refresh token di backend.
        try {
            if (currentSession?.refreshToken) {
                await logoutService(currentSession.refreshToken);
            }
        } catch (error) {
            console.error("Gagal mencabut refresh token:", error);
        }
    }, [session]);

    const contextValue = useMemo<AuthContextValue>(
        () => ({
            session,
            isAuthenticated: session !== null,
            setSession,
            logout,
        }),
        [session, setSession, logout],
    );

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextValue => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth harus digunakan di dalam AuthProvider",
        );
    }

    return context;
};
