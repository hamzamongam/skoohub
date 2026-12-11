import { call, ORPCError } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The real middleware runs; only the session lookup and services are faked.
const getSession = vi.fn();
vi.mock("@/server/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("./user.module", () => ({
	userService: {
		list: vi.fn().mockResolvedValue({
			data: [],
			meta: { total: 0, page: 1, totalPages: 0 },
		}),
	},
}));
vi.mock("@/features/school/domain/school.module", () => ({
	schoolService: {
		stats: vi.fn().mockResolvedValue({
			total: 0,
			pendingOnboarding: 0,
			completed: 0,
			newLast30Days: 0,
		}),
	},
}));

const { userRouter } = await import("./user.router");
const { schoolRouter } = await import("@/features/school/domain/school.router");

const context = { headers: new Headers(), requestId: "test" };
const signInAs = (role: string | null) =>
	getSession.mockResolvedValue(
		role && { user: { id: "u1", role, schoolId: "s1" }, session: {} },
	);

const callAs = async (role: string | null) => {
	signInAs(role);
	return Promise.allSettled([
		call(userRouter.list, { page: 1, limit: 10 }, { context }),
		call(schoolRouter.stats, undefined, { context }),
	]);
};

describe("platform routes are for super admins only", () => {
	beforeEach(() => getSession.mockReset());

	it.each(["user", "student", "teacher", "schoolAdmin"])(
		"rejects %s with FORBIDDEN",
		async (role) => {
			for (const result of await callAs(role)) {
				expect(result.status).toBe("rejected");
				const error = (result as PromiseRejectedResult).reason;
				expect(error).toBeInstanceOf(ORPCError);
				expect(error.code).toBe("FORBIDDEN");
			}
		},
	);

	it("rejects anonymous requests with UNAUTHORIZED", async () => {
		for (const result of await callAs(null)) {
			expect((result as PromiseRejectedResult).reason.code).toBe(
				"UNAUTHORIZED",
			);
		}
	});

	it("allows super admins", async () => {
		const results = await callAs("superAdmin");
		expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
	});
});
