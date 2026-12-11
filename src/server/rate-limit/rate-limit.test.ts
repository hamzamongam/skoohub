import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory counters instead of the rate_limit table.
const counts = vi.hoisted(() => new Map<string, number>());
vi.mock("@/server/rate-limit/rate-limit.repo", () => ({
	RateLimitRepository: class {
		async hit(key: string, now: number) {
			const count = (counts.get(key) ?? 0) + 1;
			counts.set(key, count);
			return { count, windowStartedAt: now };
		}
		async deleteOlderThan() {}
	},
}));
vi.mock("@/config/env", () => ({
	env: {
		RATE_LIMIT: "on",
		NODE_ENV: "test",
		IP_ADDRESS_HEADERS: [],
		TRUSTED_PROXIES: [],
	},
}));

import { rateLimit } from "./index";

/** Calls the middleware the way oRPC does; resolves "ok" when allowed. */
async function call(
	mw: ReturnType<typeof rateLimit<{ email: string }>>,
	email: string,
) {
	const run = mw as unknown as (
		opts: { context: { headers: Headers }; next: () => Promise<string> },
		input: { email: string },
	) => Promise<string>;
	return run(
		{ context: { headers: new Headers() }, next: async () => "ok" },
		{
			email,
		},
	);
}

describe("rateLimit", () => {
	beforeEach(() => counts.clear());

	it("uses a key's own rule when it gives one", async () => {
		// Default rule allows 1; the email key's own rule allows 3.
		const mw = rateLimit<{ email: string }>(
			"login",
			{ window: 60, max: 1 },
			(input) => [
				{ key: `email:${input.email}`, rule: { window: 60, max: 3 } },
			],
		);
		await expect(call(mw, "a@x.com")).resolves.toBe("ok");
		await expect(call(mw, "a@x.com")).resolves.toBe("ok");
		await expect(call(mw, "a@x.com")).resolves.toBe("ok");
		await expect(call(mw, "a@x.com")).rejects.toMatchObject({
			code: "TOO_MANY_REQUESTS",
		});
	});

	it("applies the default rule to plain string keys", async () => {
		const mw = rateLimit<{ email: string }>(
			"login",
			{ window: 60, max: 1 },
			(input) => [`email:${input.email}`],
		);
		await expect(call(mw, "b@x.com")).resolves.toBe("ok");
		await expect(call(mw, "b@x.com")).rejects.toMatchObject({
			code: "TOO_MANY_REQUESTS",
		});
	});
});
