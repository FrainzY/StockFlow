import api from "../../../lib/api";

import type {
    UserApiResponse,
    UserParams,
    User,
    CreateUserRequest,
    UpdateUserRequest,
    UpdateUserStatusRequest,
} from "../types/user.types";

interface UserMutationResponse {
    status: string;
    message: string;
    data?: User;
}

export const getUsers = async (
    params: UserParams = {},
): Promise<UserApiResponse> => {
    const response = await api.get<UserApiResponse>(
        "/users",
        {
            params,
        },
    );

    return response.data;
};

export const createUser = async (
    payload: CreateUserRequest,
): Promise<UserMutationResponse> => {
    const response = await api.post<UserMutationResponse>(
        "/users",
        payload,
    );

    return response.data;
};

export const updateUser = async (
    id: number,
    payload: UpdateUserRequest,
): Promise<UserMutationResponse> => {
    const response = await api.put<UserMutationResponse>(
        `/users/${id}`,
        payload,
    );

    return response.data;
};

export const updateUserStatus = async (
    id: number,
    payload: UpdateUserStatusRequest,
): Promise<UserMutationResponse> => {
    const response = await api.patch<UserMutationResponse>(
        `/users/${id}/status`,
        payload,
    );

    return response.data;
};
