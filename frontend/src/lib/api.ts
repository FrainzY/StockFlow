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

let refreshPromise: Promise<string> | null = null;

api.interceptors.request.use((config) => {
    const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

    if (storedSession) {
        const session: StoredSession = JSON.parse(storedSession);

        if (session.accessToken) {
            config.headers.Authorization = `Bearer ${session.accessToken}`;
        }
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config as RetryRequestConfig;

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

        const storedSession = localStorage.getItem(AUTH_STORAGE_KEY);

        if (!storedSession) {
            return Promise.reject(error);
        }

        try {
            const session: StoredSession = JSON.parse(storedSession);

            if (!refreshPromise) {
                refreshPromise = refreshAccessToken(session.refreshToken)
                .then((data) => {
                    const newSession: StoredSession = {
                        accessToken: data.access_token,
                        refreshToken: data.refresh_token,
                        user: data.user,
                    };

                    localStorage.setItem(
                        AUTH_STORAGE_KEY,
                        JSON.stringify(newSession),
                    );

                    return data.access_token;
                })
                .finally(() => {
                    refreshPromise = null;
                });
            }

            const newAccessToken = await refreshPromise;

            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

            return api(originalRequest);
        } catch (refreshError) {
            localStorage.removeItem(AUTH_STORAGE_KEY);

            window.dispatchEvent(
                new Event("stockflow:session-expired"),
            );

            return Promise.reject(refreshError);
        }
    },
);

export default api;