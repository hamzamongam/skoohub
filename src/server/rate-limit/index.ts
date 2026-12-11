import "server-only";
import { ORPCError, os } from "@orpc/server";
import { env } from "@/config/env";
import { prisma } from "@/db";
import { logger } from "@/server/logger";
import type { Context } from "@/server/orpc/context";
import { RateLimitRepository } from "@/server/rate-limit/rate-limit.repo";
import { getClientIp } from "@/server/utils/client-ip";

const rateLimitRepository = new RateLimitRepository(prisma);

/** Base context, plus `user` when used after requiredAuthMiddleware. */
type RateLimitContext = Context & { user?: { id: string } };

export interface RateLimitRule {
	/** Window length in seconds, at most MAX_WINDOW_SECONDS. */
	window: number;
	/** Requests allowed per window. */
	max: number;
}

/**
 * On in production by default (Better Auth's default too). Override with
 * RATE_LIMIT=on|off, e.g. to try it locally.
 */
export const rateLimitEnabled = env.RATE_LIMIT
	? env.RATE_LIMIT === "on"
	: env.NODE_ENV === "production";

/** Longest window any limit uses (ours and Better Auth's); rows older are dead. */
const MAX_WINDOW_SECONDS = 600;
const PRUNE_EVERY_MS = 60_000;
let lastPrunedAt = 0;

/**
 * Deletes expired counters at most once a minute per server process, so
 * random keys (e.g. made-up emails) can't grow the table without bound.
 * Better Auth also prunes this table, but only when one of its own limits
 * resets, which traffic to our oRPC procedures never triggers.
 */
function pruneExpired(now: number) {
	if (now - lastPrunedAt < PRUNE_EVERY_MS) return;
	lastPrunedAt = now;
	rateLimitRepository
		.deleteOlderThan(now - MAX_WINDOW_SECONDS * 1000)
		.catch((err) => logger.error({ err }, "Pruning rate_limit rows failed"));
}

/**
 * Counts one request for `key` and reports whether it is allowed.
 * Shares the rate_limit table with Better Auth.
 */
export async function consumeRateLimit(key: string, rule: RateLimitRule) {
	if (rule.window > MAX_WINDOW_SECONDS)
		throw new Error(`Rate limit window over ${MAX_WINDOW_SECONDS}s`);
	const now = Date.now();
	pruneExpired(now);
	const { count, windowStartedAt } = await rateLimitRepository.hit(
		key,
		now,
		now - rule.window * 1000,
	);
	const retryAfter = Math.ceil(
		(windowStartedAt + rule.window * 1000 - now) / 1000,
	);
	return { allowed: count <= rule.max, retryAfter };
}

let warnedNoIp = false;

/** A key with its own rule, instead of the procedure's default one. */
export interface RateLimitPart {
	key: string;
	rule: RateLimitRule;
}

/**
 * oRPC middleware: limits a procedure per key. `by` builds the key parts
 * (e.g. `ip:…` and the email being tried); every part is checked and
 * undefined parts are skipped. `ip` is undefined when it can't be trusted
 * (see server/utils/client-ip.ts): then there's no per-IP limit, rather than
 * one bucket shared by every visitor. A part may be `{ key, rule }` to use
 * a different rule for that key.
 *   .use(rateLimit("login", { window: 60, max: 10 }, (input, ip) => [ip && `ip:${ip}`]))
 */
export function rateLimit<TInput>(
	name: string,
	rule: RateLimitRule,
	by: (
		input: TInput,
		ip: string | undefined,
		context: RateLimitContext,
	) => (string | RateLimitPart | undefined)[] = (_, ip) => [ip && `ip:${ip}`],
) {
	return os
		.$context<RateLimitContext>()
		.middleware(async ({ context, next }, input: TInput) => {
			if (!rateLimitEnabled) return next();
			const ip = getClientIp(context.headers);
			if (!ip && !warnedNoIp && env.NODE_ENV === "production") {
				warnedNoIp = true;
				logger.warn(
					"Rate limiting can't determine client IPs, so per-IP limits are off. Set IP_ADDRESS_HEADERS or TRUSTED_PROXIES for your proxy.",
				);
			}
			for (const part of by(input, ip, context)) {
				if (!part) continue;
				const { key, rule: partRule } =
					typeof part === "string" ? { key: part, rule } : part;
				const { allowed, retryAfter } = await consumeRateLimit(
					`orpc:${name}:${key.toLowerCase()}`,
					partRule,
				);
				if (!allowed)
					throw new ORPCError("TOO_MANY_REQUESTS", {
						status: 429,
						message: `Too many attempts. Try again in ${retryAfter} seconds.`,
						data: { retryAfter },
					});
			}
			return next();
		});
}
