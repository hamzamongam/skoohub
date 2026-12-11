import { describe, expect, it } from "vitest";
import { SetRoleSchema } from "./user.schema";

describe("SetRoleSchema", () => {
	it.each(["user", "schoolAdmin", "superAdmin"])("accepts %s", (role) => {
		expect(SetRoleSchema.safeParse({ id: "u1", role }).success).toBe(true);
	});

	// These need a teacher or student profile, which only their school creates.
	it.each(["teacher", "student"])("refuses %s", (role) => {
		expect(SetRoleSchema.safeParse({ id: "u1", role }).success).toBe(false);
	});
});
