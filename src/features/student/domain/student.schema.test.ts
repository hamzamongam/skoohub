import { describe, expect, it } from "vitest";
import { StudentSchemaInput } from "./student.schema";

describe("StudentSchemaInput image", () => {
	const parseImage = (image: unknown) =>
		StudentSchemaInput.shape.image.safeParse(image).success;

	it.each([
		"https://cdn.example/students/1.png",
		"/uploads/students/1768409685664-img_8545.jpg",
		null,
		undefined,
	])("accepts %s", (image) => {
		expect(parseImage(image)).toBe(true);
	});

	it.each([
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"/uploads/../.env",
		"//evil.example/x.png",
	])("rejects %s", (image) => {
		expect(parseImage(image)).toBe(false);
	});

	it("rejects files over 5MB", () => {
		const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png");
		expect(parseImage(big)).toBe(false);
	});
});
