"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { makeQueryClient } from "./query-client";

/** One QueryClient per browser session (and per request on the server). */
export function TanStackQueryProvider({ children }: { children: ReactNode }) {
	const [queryClient] = useState(makeQueryClient);
	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}
