export interface LoginRequest {
    email: string;
    password: string;
}

export interface ForgotPasswordRequest {
    email: string;
}

export interface ResetPasswordRequest {
    token: string;
    new_password: string;
}

export interface LoginResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
    user: User;
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: "admin" | "manager" | "staff";
}

export interface AuthApiResponse<T> {
    status: string;
    data: T;
}