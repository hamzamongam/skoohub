import "server-only";
import { Writable } from "node:stream";
import pino from "pino";
import PinoPretty from "pino-pretty";
import { env } from "@/config/env";

/**
 * Where log lines go.
 * - production/test: JSON to stdout (for log collectors).
 * - development: readable, coloured lines written through console.log.
 *   `next dev` shows (and saves to .next/dev/logs) what goes through console,
 *   but not pino's direct writes to stdout, so logs went missing in dev.
 */
function destination() {
	if (env.NODE_ENV !== "development") return undefined;
	const toConsole = new Writable({
		write(chunk, _encoding, callback) {
			console.log(String(chunk).trimEnd());
			callback();
		},
	});
	return PinoPretty({
		colorize: true,
		translateTime: "SYS:HH:MM:ss",
		ignore: "pid,hostname",
		destination: toConsole,
	});
}

/**
 * Structured logger. Use child loggers to add context:
 *   logger.child({ requestId }).warn({ userId }, "Something odd")
 */
export const logger = pino(
	{
		level: env.LOG_LEVEL ?? (env.NODE_ENV === "production" ? "info" : "debug"),
		// Never log secrets, even if an object containing them is passed in.
		redact: {
			paths: [
				"password",
				"*.password",
				"newPassword",
				"*.newPassword",
				"headers.cookie",
				"*.headers.cookie",
			],
			censor: "[redacted]",
		},
	},
	destination(),
);
