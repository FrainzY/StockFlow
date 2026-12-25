import { useMutation } from "@tanstack/react-query";

import { forgotPassword } from "../services/auth.service";
import type { ForgotPasswordRequest } from "../types/auth.types";

export const useForgotPassword = () => {
    return useMutation({
        mutationFn: (payload: ForgotPasswordRequest) =>
            forgotPassword(payload),
    });
};