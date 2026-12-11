import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

/** Fixed-window counters in the rate_limit table (shared with Better Auth). */
export class RateLimitRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Counts one hit for `key` and returns the window's count and start.
	 * One atomic statement, so concurrent requests can't slip past the limit:
	 * a window older than `windowStart` restarts at 1.
	 */
	async hit(key: string, now: number, windowStart: number) {
		const [row] = await this.prisma.$queryRaw<
			{ count: number; lastRequest: bigint }[]
		>`
      INSERT INTO "rate_limit" ("id", "key", "count", "lastRequest")
      VALUES (${crypto.randomUUID()}, ${key}, 1, ${now})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limit"."lastRequest" <= ${windowStart} THEN 1 ELSE "rate_limit"."count" + 1 END,
        "lastRequest" = CASE WHEN "rate_limit"."lastRequest" <= ${windowStart} THEN ${now} ELSE "rate_limit"."lastRequest" END
      RETURNING "count", "lastRequest"`;
		return { count: row.count, windowStartedAt: Number(row.lastRequest) };
	}

	/** Deletes counters whose last window started before `cutoff`. */
	async deleteOlderThan(cutoff: number) {
		await this.prisma.rateLimit.deleteMany({
			where: { lastRequest: { lt: cutoff } },
		});
	}
}
