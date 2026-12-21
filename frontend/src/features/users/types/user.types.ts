export type UserRole = "admin" | "manager" | "staff";

export type UserStatus = "active" | "inactive";

export interface User {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    created_at: string;
}

export interface UserParams {
    page?: number;
    limit?: number;
    search?: string;
}

export interface UserApiResponse {
    status: string;
    data: User[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}

export interface CreateUserRequest {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    status: UserStatus;
}

export interface UpdateUserRequest {
    name: string;
    email: string;
    role: UserRole;
}

export interface UpdateUserStatusRequest {
    status: UserStatus;
}
