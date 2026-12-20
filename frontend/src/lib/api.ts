import axios, { type InternalAxiosRequestConfig } from "axios";

import { refreshAccessToken } from "./auth-refresh";

const AUTH_STORAGE_KEY = "stockflow_auth";

interface StoredSession {
    accessToken: string;
    refreshToken: string;
    user: {
        id: number;
        name: string;
        email: string;
        role: "admin" | "manager" | "staff";
    };
}

interface RetryRequestConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

// Menyimpan satu proses refresh untuk seluruh request.
let refreshPromise: Promise<StoredSession> | null = null;

// Membaca dan memvalidasi session dari localStorage.
const getStoredSession = (): StoredSession | null => {
    const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

    if (!storedSession) {
        return null;
    }

    try {
        const parsed: unknown = JSON.parse(storedSession);

        if (
            typeof parsed !== "object" ||
            parsed === null ||
            !("accessToken" in parsed) ||
            typeof parsed.accessToken !== "string" ||
            !parsed.accessToken ||
            !("refreshToken" in parsed) ||
            typeof parsed.refreshToken !== "string" ||
            !parsed.refreshToken ||
            !("user" in parsed) ||
            typeof parsed.user !== "object" ||
            parsed.user === null
        ) {
            throw new Error("Invalid session structure");
        }

        return parsed as StoredSession;
    } catch {
        clearStoredSession();
        return null;
    }
};

// Membersihkan session dan memberi tahu AuthContext.
const clearStoredSession = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);

    window.dispatchEvent(
        new Event("stockflow:session-expired"),
    );
};

// Memastikan session belum berubah selama proses refresh.
const isSameSession = (
    current: StoredSession | null,
    previous: StoredSession,
): boolean => {
    return (
        current !== null &&
        current.accessToken === previous.accessToken &&
        current.refreshToken === previous.refreshToken
    );
};

// Request interceptor.
api.interceptors.request.use((config) => {
    const session = getStoredSession();

    if (session) {
        config.headers.Authorization = `Bearer ${session.accessToken}`;
    }

    return config;
});

// Response interceptor.
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config as
            | RetryRequestConfig
            | undefined;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest.url?.includes("/auth/login") ||
            originalRequest.url?.includes("/auth/refresh")
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        const session = getStoredSession();

        if (!session) {
            return Promise.reject(error);
        }

        try {
            // Jika refresh sedang berlangsung, gunakan promise yang sama.
            if (!refreshPromise) {
                refreshPromise = refreshAccessToken(session.refreshToken)
                    .then((data) => {
                        const currentSession = getStoredSession();

                        // Jangan menimpa session baru atau session yang sudah logout.
                        if (!isSameSession(currentSession, session)) {
                            throw new Error(
                                "Session sudah berubah. Refresh dibatalkan.",
                            );
                        }

                        const newSession: StoredSession = {
                            accessToken: data.access_token,
                            refreshToken: data.refresh_token,
                            user: data.user,
                        };

                        localStorage.setItem(
                            AUTH_STORAGE_KEY,
                            JSON.stringify(newSession),
                        );

                        return newSession;
                    })
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            const newSession = await refreshPromise;

            originalRequest.headers.Authorization =
                `Bearer ${newSession.accessToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            const currentSession = getStoredSession();

            // Hanya hapus session jika refresh ditolak karena
            // refresh token tidak valid atau sudah kedaluwarsa.
            if (
                axios.isAxiosError(refreshError) &&
                refreshError.response?.status === 401 &&
                isSameSession(currentSession, session)
            ) {
                clearStoredSession();
            }

            return Promise.reject(refreshError);
        }
    },
);

export default api;
