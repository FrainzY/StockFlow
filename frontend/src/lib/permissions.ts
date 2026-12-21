import type { User } from "../features/auth/types/auth.types";

export type UserRole = User["role"];

export const rolePermissions = {
    admin: {
        canManageMasterData: true,
        canCreateStockTransaction: true,
        canManageUsers: true,
    },
    manager: {
        canManageMasterData: true,
        canCreateStockTransaction: true,
        canManageUsers: false,
    },
    staff: {
        canManageMasterData: false,
        canCreateStockTransaction: false,
        canManageUsers: false,
    },
} satisfies Record<UserRole, {
    canManageMasterData: boolean;
    canCreateStockTransaction: boolean;
    canManageUsers: boolean;
}>;

export const getPermissions = (role: UserRole) => {
    return rolePermissions[role];
};
