import axios from "axios";

import type {
    AuthApiResponse,
    LoginResponse,
} from "../features/auth/types/auth.types";

const refreshApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

export const refreshAccessToken = async (
    refreshToken: string,
): Promise<LoginResponse> => {
    const response = await refreshApi.post<AuthApiResponse<LoginResponse>>(
        "/auth/refresh",
        {
            refresh_token: refreshToken,
        },
    );

    return response.data.data;
};