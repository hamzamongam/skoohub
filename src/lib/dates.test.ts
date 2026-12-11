import { describe, expect, it } from "vitest";
import {
	daysBetween,
	formatIsoDate,
	isoDateToUtc,
	todayIso,
} from "@/lib/dates";

describe("dates", () => {
	it("uses the app time zone for today, not UTC", () => {
		// 20:00 UTC on 9 Dec is already 10 Dec in Asia/Kolkata (UTC+5:30).
		expect(todayIso(new Date("2026-12-09T20:00:00Z"))).toBe("2026-12-10");
		expect(todayIso(new Date("2026-12-09T10:00:00Z"))).toBe("2026-12-09");
	});

	it("counts calendar days between dates", () => {
		expect(daysBetween("2026-12-09", "2026-12-09")).toBe(0);
		expect(daysBetween("2026-12-09", "2026-12-12")).toBe(3);
		expect(daysBetween("2026-12-09", "2026-12-01")).toBe(-8);
		expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2); // across a DST change elsewhere
	});

	it("stores date-only values at UTC midnight and formats them without shifting", () => {
		expect(isoDateToUtc("2027-01-15").toISOString()).toBe(
			"2027-01-15T00:00:00.000Z",
		);
		expect(formatIsoDate("2027-01-15")).toContain("2027");
		expect(formatIsoDate("2027-01-15")).toMatch(/15/);
	});
});
