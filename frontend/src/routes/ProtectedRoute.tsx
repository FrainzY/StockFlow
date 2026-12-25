import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../features/auth/context/auth.context";
import type { User } from "../features/auth/types/auth.types";

type UserRole = User["role"];

interface ProtectedRouteProps {
    allowedRoles?: UserRole[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
    const { isAuthenticated, session } = useAuth();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (
        allowedRoles &&
        (!session?.user || !allowedRoles.includes(session.user.role))
    ) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
