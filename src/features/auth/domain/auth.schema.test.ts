import { describe, expect, it } from "vitest";
import { SignUpSchema } from "./auth.schema";

describe("SignUpSchema name", () => {
	const base = { email: "a@example.com", password: "password123" };

	it("accepts an ordinary name", () => {
		expect(
			SignUpSchema.safeParse({ ...base, name: "Anu K. O'Neil" }).success,
		).toBe(true);
	});

	it.each([
		"<b>Admin</b>",
		"click https://evil.example",
		"visit www.evil.example",
	])("rejects links and HTML in the name: %s", (name) => {
		expect(SignUpSchema.safeParse({ ...base, name }).success).toBe(false);
	});
});
