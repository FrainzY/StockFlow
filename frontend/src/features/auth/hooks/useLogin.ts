import { useMutation } from "@tanstack/react-query";

import { login } from "../services/auth.service";
import type { LoginRequest } from "../types/auth.types";

export const useLogin = () => {
    return useMutation({
        mutationFn: (payload: LoginRequest) => login(payload),
    });
};