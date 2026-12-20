import {
    createContext,
    useContext,
    useEffect,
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

const AUTH_STORAGE_KEY = "stockflow_auth";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getStoredSession = (): AuthSession | null => {
    try {
        const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

        return storedSession ? JSON.parse(storedSession) as AuthSession : null;
    } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
    }
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [session, setSessionState] = useState<AuthSession | null>(
        getStoredSession,
    );

    useEffect(() => {
        const handleSessionExpired = () => {
            localStorage.removeItem(AUTH_STORAGE_KEY);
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

    const setSession = (data: LoginResponse) => {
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
    };

    const logout = async () => {
        const refreshToken = session?.refreshToken;

        try {
            if (refreshToken) {
                await logoutService(refreshToken);
            }
        } catch (error) {
            console.error("Gagal mencabut refresh token:", error);
        } finally {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            setSessionState(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                session,
                isAuthenticated: Boolean(session?.accessToken),
                setSession,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth harus digunakan di dalam AuthProvider");
    }

    return context;
};