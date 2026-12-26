import { Navigate, Outlet, useLocation } from "react-router-dom";

import type { User } from "../features/auth/types/auth.types";
import { useAuth } from "../features/auth/context/useAuth";

type UserRole = User["role"];

interface ProtectedRouteProps {
    allowedRoles?: UserRole[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
    const { isAuthenticated, session } = useAuth();
    const location = useLocation();

    if (!isAuthenticated || !session?.user) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    if (
        allowedRoles &&
        !allowedRoles.includes(session.user.role)
    ) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
