import "server-only";
import { createRouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { io } from "next/cache";
import { headers } from "next/headers";
import { router } from "@/features/router";
import { type Context, requestIdFrom } from "@/server/orpc/context";

/**
 * oRPC client for Server Components: calls procedures in-process (no HTTP)
 * with the current request's headers, so auth middleware sees the session.
 * Query keys match the browser's `orpc` utils, so prefetched data hydrates.
 */
const serverClient = createRouterClient(router, {
	context: async (): Promise<Context> => {
		// Procedures read the clock, random IDs and the database: per-request
		// work that must stay out of the prerendered shell (Cache Components).
		await io();
		const requestHeaders = new Headers(await headers());
		return {
			headers: requestHeaders,
			requestId: requestIdFrom(requestHeaders),
		};
	},
});

export const serverOrpc = createTanstackQueryUtils(serverClient);
