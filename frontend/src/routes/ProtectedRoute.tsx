import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../features/auth/context/auth.context";
import type { UserRole } from "../features/users/types/user.types";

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
        (!session?.user || !allowedRoles.includes(session.user.role as UserRole))
    ) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
