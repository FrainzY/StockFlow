import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60,
            gcTime: 1000 * 60 * 5,
            retry: 1,
            retryDelay: 1000,
            refetchOnWindowFocus: false,
        },
    },
});

export default queryClient;