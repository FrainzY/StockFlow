import api from "../../../lib/api";

import type {
    AuthApiResponse,
    LoginRequest,
    LoginResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
} from "../types/auth.types";

export const login = async (
    payload: LoginRequest,
): Promise<LoginResponse> => {
    const response = await api.post<AuthApiResponse<LoginResponse>>(
        "/auth/login",
        payload,
    );

    return response.data.data;
};

export const refreshToken = async (
    token: string,
): Promise<LoginResponse> => {
    const response = await api.post<AuthApiResponse<LoginResponse>>(
        "/auth/refresh",
        {
            refresh_token: token,
        },
    );

    return response.data.data;
};

export const logout = async (token: string): Promise<void> => {
    await api.post("/auth/logout", {
        refresh_token: token,
    });
};

export const forgotPassword = async (
    payload: ForgotPasswordRequest,
): Promise<void> => {
    await api.post("/auth/forgot-password", payload);
};

export const resetPassword = async (
    payload: ResetPasswordRequest,
): Promise<void> => {
    await api.post("/auth/reset-password", payload);
};