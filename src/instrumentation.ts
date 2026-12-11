/**
 * Runs once when a Next.js server starts.
 * - register(): validates environment variables, so a bad .env fails at boot.
 * - onRequestError(): logs server errors from pages and route handlers.
 * Imports are dynamic and limited to the Node.js runtime.
 */
import type { Instrumentation } from "next";

export async function register() {
	if (process.env.NEXT_RUNTIME === "nodejs") {
		await import("@/config/env");
	}
}

export const onRequestError: Instrumentation.onRequestError = async (
	error,
	request,
	context,
) => {
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	const { logger } = await import("@/server/logger");
	logger.error(
		{
			err: error,
			path: request.path,
			method: request.method,
			route: context.routePath,
		},
		"Unhandled server error",
	);
};
