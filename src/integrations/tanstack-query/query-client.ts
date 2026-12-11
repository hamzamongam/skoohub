import { QueryClient } from "@tanstack/react-query";

/**
 * Shared QueryClient settings for the browser and for server prefetching.
 * staleTime keeps server-prefetched data fresh, so the browser doesn't refetch
 * it right after hydration.
 */
export function makeQueryClient() {
	return new QueryClient({
		defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
	});
}
