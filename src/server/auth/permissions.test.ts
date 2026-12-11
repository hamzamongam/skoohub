import { describe, expect, it } from "vitest";
import { roles } from "./permissions";

// What each UserAdminApi call needs from Better Auth's admin plugin.
const NEEDED = [
	{ user: ["create"] },
	{ user: ["set-role"] },
	{ user: ["ban"] }, // ban and unban
	{ session: ["revoke"] },
] as const;

// Admin powers the app never uses, so no role may have them.
const UNUSED = [
	{ user: ["impersonate"] },
	{ user: ["delete"] },
	{ user: ["set-password"] },
	{ user: ["update"] },
	{ user: ["list"] },
	{ session: ["delete"] },
] as const;

describe("Better Auth admin permissions", () => {
	it("give super admins exactly what user management calls", () => {
		for (const permission of NEEDED)
			expect(roles.superAdmin.authorize(permission).success).toBe(true);
		for (const permission of UNUSED)
			expect(roles.superAdmin.authorize(permission).success).toBe(false);
	});

	it("give every other role nothing", () => {
		for (const role of [
			roles.user,
			roles.student,
			roles.teacher,
			roles.schoolAdmin,
		])
			for (const permission of [...NEEDED, ...UNUSED])
				expect(role.authorize(permission).success).toBe(false);
	});
});
