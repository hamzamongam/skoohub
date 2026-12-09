import { createRequire } from "node:module";
import { join } from "node:path";
import pino from "pino";

/**
 * Configure Pino logger based on environment.
 * Development: Pretty printing with colors
 * Production: JSON format for structured logging
 */
const isDevelopment = process.env.NODE_ENV === "development";

/**
 * Resolve pino-pretty to an absolute path from the project root.
 * Pino normally resolves transport targets relative to the calling file, but under
 * Vite 8's module runner the caller isn't a real file path, so a bare
 * "pino-pretty" target throws "unable to determine transport target".
 */
const prettyTarget = isDevelopment
	? createRequire(join(process.cwd(), "package.json")).resolve("pino-pretty")
	: undefined;

export const logger = pino({
	level: process.env.LOG_LEVEL || (isDevelopment ? "debug" : "info"),
	transport: isDevelopment
		? {
				target: prettyTarget as string,
				options: {
					colorize: true,
					translateTime: "HH:MM:ss Z",
					ignore: "pid,hostname",
				},
			}
		: undefined,
});
