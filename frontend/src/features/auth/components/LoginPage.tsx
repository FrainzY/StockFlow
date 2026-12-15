import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useLogin } from "../hooks/useLogin";
import { useAuth } from "../context/auth.context";

const LoginPage = () => {
    const navigate = useNavigate();
    const loginMutation = useLogin();
    const { setSession } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        loginMutation.mutate(
            { email, password },
            {
                onSuccess: (data) => {
                    setSession(data);
                    navigate("/dashboard", { replace: true });
                },
            },
        );
    };

    return (
        <div>
            <h1>StockFlow Login</h1>

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                    />
                </div>

                {loginMutation.isError && (
                    <p>
                        Login gagal. Periksa kembali email dan password.
                    </p>
                )}

                <button type="submit" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? "Memproses..." : "Login"}
                </button>
            </form>
        </div>
    );
};

export default LoginPage;