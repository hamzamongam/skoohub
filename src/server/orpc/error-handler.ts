import "server-only";
import { ORPCError } from "@orpc/server";
import { APIError } from "better-auth";
import { ZodError, z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import type { Context } from "@/server/orpc/context";

/**
 * Global oRPC interceptor: maps domain and library errors to ORPCError so
 * clients get a consistent { code, message, data } shape, and hides details
 * of unexpected errors. Registered in app/api/rpc/[...rest]/route.ts.
 */
export async function onGlobalError<T>({
	next,
	context,
	request,
}: {
	next: () => Promise<T>;
	context: Context;
	request: { url: URL };
}) {
	try {
		return await next();
	} catch (error) {
		// Better Auth API errors (wrong password, duplicate email, ...).
		if (error instanceof APIError) {
			throw new ORPCError(String(error.status), {
				defined: true,
				status: error.statusCode,
				message: error.message,
			});
		}
		// Domain errors thrown by services.
		if (error instanceof AppError) {
			throw new ORPCError(error.code, {
				defined: true,
				message: error.message,
				data: error.details,
			});
		}
		// A record was removed between a service's check and its write (e.g.
		// deleted in another tab): report it like any missing record.
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2025"
		) {
			throw new ORPCError("NOT_FOUND", {
				defined: true,
				message: "Record not found",
			});
		}
		// Validation done inside services (contract input is validated by oRPC).
		if (error instanceof ZodError) {
			throw new ORPCError("BAD_REQUEST", {
				defined: true,
				message: "Validation failed",
				data: z.flattenError(error).fieldErrors,
			});
		}
		if (error instanceof ORPCError) throw error;

		// Only unexpected errors are logged; the ones above are normal outcomes.
		logger.error(
			{ err: error, requestId: context.requestId, path: request.url.pathname },
			"Unexpected API error",
		);
		throw new ORPCError("INTERNAL_SERVER_ERROR", {
			defined: true,
			message: "Unable to complete this request. Please try again later.",
		});
	}
}
