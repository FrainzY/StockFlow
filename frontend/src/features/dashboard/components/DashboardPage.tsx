import { useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/context/auth.context";

const DashboardPage = () => {
    const navigate = useNavigate();
    const { session, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <div>
            <h1>StockFlow Dashboard</h1>

            <h2>Informasi User</h2>

            <p>Nama: {session?.user.name}</p>
            <p>Email: {session?.user.email}</p>
            <p>Role: {session?.user.role}</p>

            <button onClick={handleLogout}>
                Logout
            </button>
        </div>
    );
};

export default DashboardPage;