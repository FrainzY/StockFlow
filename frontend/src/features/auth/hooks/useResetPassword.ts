import { useMutation } from "@tanstack/react-query";

import { resetPassword } from "../services/auth.service";
import type { ResetPasswordRequest } from "../types/auth.types";

export const useResetPassword = () => {
    return useMutation({
        mutationFn: (payload: ResetPasswordRequest) =>
            resetPassword(payload),
    });
};