import { createContext } from "react";

import type { LoginResponse, User } from "../types/auth.types";

export interface AuthSession {
    accessToken: string;
    refreshToken: string;
    user: User;
}

export interface AuthContextValue {
    session: AuthSession | null;
    isAuthenticated: boolean;
    setSession: (data: LoginResponse) => void;
    logout: () => Promise<void>;
}

export const AUTH_STORAGE_KEY = "stockflow_auth";

export const AuthContext = createContext<AuthContextValue | undefined>(
    undefined,
);
