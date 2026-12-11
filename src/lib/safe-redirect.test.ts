import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
	it("keeps same-site paths with query and hash", () => {
		expect(safeRedirectPath("/tasks?tab=overdue#top")).toBe(
			"/tasks?tab=overdue#top",
		);
		expect(safeRedirectPath("/users")).toBe("/users");
	});

	it.each([
		"//evil.com",
		"/\\evil.com",
		"/\\/evil.com",
		"/\t/evil.com",
		"/\n/evil.com",
		"https://evil.com",
		"javascript:alert(1)",
		"evil.com",
		"",
	])("rejects %j", (url) => {
		expect(safeRedirectPath(url)).toBe("/");
	});

	it("uses the fallback for missing values", () => {
		expect(safeRedirectPath(null, "/tasks")).toBe("/tasks");
		expect(safeRedirectPath(undefined)).toBe("/");
	});
});
