import { describe, expect, it } from "vitest";
import {
	banDenialReason,
	canManageUser,
	canManageUsers,
	manageDenialReason,
	roleDenialReason,
	SCHOOL_DEACTIVATION_REASON,
	unbanDenialReason,
} from "./user.policy";

const superAdmin = { id: "sa", role: "superAdmin" as const };
const schoolAdmin = { id: "ad", role: "schoolAdmin" as const };
const member = { id: "u1", role: "user" as const, schoolId: null };

describe("user policy", () => {
	it("lets only super admins manage users", () => {
		expect(canManageUsers(superAdmin)).toBe(true);
		expect(canManageUsers(schoolAdmin)).toBe(false);
		expect(canManageUser(schoolAdmin, member)).toBe(false);
		expect(canManageUser(superAdmin, member)).toBe(true);
	});

	it("never allows acting on your own account", () => {
		expect(manageDenialReason(superAdmin, superAdmin)).toMatch(/own account/);
	});

	it("refuses to ban super admins", () => {
		expect(banDenialReason({ id: "x", role: "superAdmin" })).toMatch(
			/Change their role first/,
		);
		expect(banDenialReason({ id: "x", role: "teacher" })).toBeNull();
	});

	it("allows school roles only for users with a school", () => {
		expect(roleDenialReason(member, "teacher")).toMatch(/isn't linked/);
		expect(
			roleDenialReason({ ...member, schoolId: "s1" }, "teacher"),
		).toBeNull();
		expect(roleDenialReason(member, "superAdmin")).toBeNull();
		expect(roleDenialReason(member, "user")).toBeNull();
	});

	it("leaves school deactivations to the school", () => {
		expect(
			unbanDenialReason({ banReason: SCHOOL_DEACTIVATION_REASON }),
		).toMatch(/Staff page/);
		expect(unbanDenialReason({ banReason: "Spam" })).toBeNull();
		expect(unbanDenialReason({ banReason: null })).toBeNull();
	});

	it("keeps school members in a school role", () => {
		const inSchool = { ...member, role: "teacher" as const, schoolId: "s1" };
		expect(roleDenialReason(inSchool, "user")).toMatch(/belongs to a school/);
		expect(roleDenialReason(inSchool, "superAdmin")).toMatch(
			/belongs to a school/,
		);
	});
});
