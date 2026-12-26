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

interface RefreshOperation {
    refreshToken: string;
    promise: Promise<StoredSession>;
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

let refreshOperation: RefreshOperation | null = null;

// Menghapus session dari localStorage.
const clearStoredSession = (): void => {
    try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (error) {
        console.error("Gagal menghapus session:", error);
    }

    window.dispatchEvent(
        new Event("stockflow:session-expired"),
    );
};

// Memvalidasi struktur session.
const isValidStoredSession = (
    value: unknown,
): value is StoredSession => {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const session = value as Record<string, unknown>;

    if (
        typeof session.accessToken !== "string" ||
        !session.accessToken.trim() ||
        typeof session.refreshToken !== "string" ||
        !session.refreshToken.trim() ||
        typeof session.user !== "object" ||
        session.user === null
    ) {
        return false;
    }

    const user = session.user as Record<string, unknown>;

    return (
        typeof session.accessToken === "string" &&
        session.accessToken.trim().length > 0 &&
        typeof session.refreshToken === "string" &&
        session.refreshToken.trim().length > 0 &&
        typeof user.id === "number" &&
        Number.isInteger(user.id) &&
        user.id > 0 &&
        typeof user.name === "string" &&
        typeof user.email === "string" &&
        ["admin", "manager", "staff"].includes(user.role as string)
    );
};

// Membaca session dari localStorage.
const getStoredSession = (): StoredSession | null => {
    try {
        const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

        if (!storedSession) {
            return null;
        }

        const parsed: unknown = JSON.parse(storedSession);

        if (!isValidStoredSession(parsed)) {
            clearStoredSession();
            return null;
        }

        return parsed;
    } catch {
        clearStoredSession();
        return null;
    }
};

// Memastikan session tidak berubah selama proses refresh.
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

// Membuat atau menggunakan proses refresh yang sedang berjalan.
const getRefreshOperation = (
    session: StoredSession,
): Promise<StoredSession> => {
    if (
        refreshOperation?.refreshToken === session.refreshToken
    ) {
        return refreshOperation.promise;
    }

    const promise = refreshAccessToken(session.refreshToken)
        .then((data) => {
            const currentSession = getStoredSession();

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

            if (!isValidStoredSession(newSession)) {
                throw new Error(
                    "Respons refresh token tidak valid.",
                );
            }

            localStorage.setItem(
                AUTH_STORAGE_KEY,
                JSON.stringify(newSession),
            );

            return newSession;
        })
        .finally(() => {
            if (refreshOperation?.promise === promise) {
                refreshOperation = null;
            }
        });

    refreshOperation = {
        refreshToken: session.refreshToken,
        promise,
    };

    return promise;
};

// Endpoint yang tidak boleh memicu refresh otomatis.
const isAuthEndpoint = (url?: string): boolean => {
    if (!url) return false;

    return [
        "/auth/login",
        "/auth/refresh",
        "/auth/logout",
        "/auth/forgot-password",
        "/auth/reset-password",
    ].some((endpoint) => url.includes(endpoint));
};

// Request interceptor.
api.interceptors.request.use((config) => {
    const session = getStoredSession();

    if (session) {
        config.headers.Authorization =
            `Bearer ${session.accessToken}`;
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
            isAuthEndpoint(originalRequest.url)
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        const session = getStoredSession();

        if (!session) {
            return Promise.reject(error);
        }

        const originalAuthorization =
            originalRequest.headers.get("Authorization");

        // Jika session sudah berubah, gunakan token terbaru.
        if (
            typeof originalAuthorization === "string" &&
            originalAuthorization !== `Bearer ${session.accessToken}`
        ) {
            originalRequest.headers.Authorization =
                `Bearer ${session.accessToken}`;

            return api(originalRequest);
        }

        try {
            const newSession = await getRefreshOperation(session);

            originalRequest.headers.Authorization =
                `Bearer ${newSession.accessToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            const currentSession = getStoredSession();

            // Hanya hapus session jika server menolak refresh
            // dan session pengguna belum berubah.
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
