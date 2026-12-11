import { describe, expect, it, vi } from "vitest";
import {
	attendanceDays,
	DashboardService,
	feeTotals,
} from "./dashboard.service";

vi.mock("server-only", () => ({}));

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);
const group = (d: string, status: string, n: number) => ({
	date: day(d),
	status,
	_count: { _all: n },
});

describe("attendanceDays", () => {
	it("counts LATE as present and fills empty days", () => {
		const days = attendanceDays(
			[
				group("2026-12-08", "PRESENT", 20),
				group("2026-12-08", "LATE", 2),
				group("2026-12-08", "ABSENT", 3),
				group("2026-12-10", "EXCUSED", 1),
			],
			"2026-12-08",
			3,
		);
		expect(days).toEqual([
			{ date: "2026-12-08", marked: 25, present: 22 },
			{ date: "2026-12-09", marked: 0, present: 0 },
			{ date: "2026-12-10", marked: 1, present: 0 },
		]);
	});
});

describe("feeTotals", () => {
	it("sums invoices and payments and counts unpaid overdue invoices", () => {
		const totals = feeTotals(
			[
				// Paid in full, past due: not overdue.
				{
					status: "PAID",
					dueDate: day("2026-11-01"),
					items: [{ amount: 1000 }],
					payments: [{ amount: 1000 }],
				},
				// Part paid, past due: overdue.
				{
					status: "PARTIALLY_PAID",
					dueDate: day("2026-12-01"),
					items: [{ amount: 500.1 }, { amount: 0.2 }],
					payments: [{ amount: 100 }],
				},
				// Unpaid, due later: not overdue.
				{
					status: "UNPAID",
					dueDate: day("2026-12-31"),
					items: [{ amount: 300 }],
					payments: [],
				},
			],
			"2026-12-10",
		);
		expect(totals).toEqual({
			invoiced: 1800.3,
			collected: 1100,
			outstanding: 700.3,
			overdueInvoices: 1,
		});
	});
});

describe("DashboardService.student", () => {
	it("reports balances and the next due invoice", async () => {
		const repo = {
			studentByUser: vi
				.fn()
				.mockResolvedValue({ id: "st1", class: { name: "Grade 1-A" } }),
			countStudentAttendance: vi
				.fn()
				.mockImplementation((_id, presentOnly) => (presentOnly ? 18 : 20)),
			studentResults: vi.fn().mockResolvedValue([
				{
					marksObtained: 30,
					examSubject: {
						maxMarks: 100,
						passingMarks: 35,
						exam: { name: "Mid-term" },
						subject: { name: "Maths" },
					},
				},
			]),
			studentInvoices: vi.fn().mockResolvedValue([
				{
					invoiceNumber: "INV-1",
					dueDate: day("2026-12-01"),
					items: [{ amount: 200 }],
					payments: [{ amount: 200 }],
				},
				{
					invoiceNumber: "INV-2",
					dueDate: day("2026-12-05"),
					items: [{ amount: 300 }],
					payments: [],
				},
				{
					invoiceNumber: "INV-3",
					dueDate: day("2026-12-20"),
					items: [{ amount: 400 }],
					payments: [{ amount: 100 }],
				},
			]),
		};
		const service = new DashboardService(repo as never);
		const result = await service.student(
			"u1",
			new Date("2026-12-10T06:00:00Z"),
		);
		expect(result).toEqual({
			className: "Grade 1-A",
			attendance: { present: 18, marked: 20 },
			results: [
				{
					exam: "Mid-term",
					subject: "Maths",
					marks: 30,
					maxMarks: 100,
					passed: false,
				},
			],
			fees: {
				outstanding: 600,
				nextDue: {
					invoiceNumber: "INV-3",
					dueDate: "2026-12-20",
					balance: 300,
				},
			},
		});
	});

	it("returns an empty overview without a student profile", async () => {
		const service = new DashboardService({
			studentByUser: vi.fn().mockResolvedValue(null),
		} as never);
		expect((await service.student("u1")).attendance).toEqual({
			present: 0,
			marked: 0,
		});
	});
});
