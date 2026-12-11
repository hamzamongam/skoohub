import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { ConflictError, NotFoundError } from "@/server/errors";
import { OnboardingRepository } from "./onboarding.repo";
import { nameFromEmail, OnboardingService } from "./onboarding.service";

describe("OnboardingService", () => {
	let service: OnboardingService;
	let repo: OnboardingRepository;

	beforeEach(() => {
		repo = new OnboardingRepository({} as unknown as PrismaClient);
		service = new OnboardingService(repo);
		vi.clearAllMocks();
	});

	describe("setupAcademicStructure", () => {
		it("should setup academic year and terms successfully", async () => {
			const schoolId = "school-1";
			const input = {
				yearName: "2025-2026",
				startDate: new Date("2025-09-01"),
				endDate: new Date("2026-06-30"),
				terms: [
					{
						name: "Term 1",
						startDate: new Date("2025-09-01"),
						endDate: new Date("2025-12-20"),
					},
				],
				gradingSystem: "GPA",
			};

			const mockAcademicYear = { id: "ay-1", ...input };

			// Mock transaction and internal calls
			vi.spyOn(repo, "transaction").mockImplementation(async (fn: any) => {
				const tx = {
					academicYear: {
						create: vi.fn().mockResolvedValue(mockAcademicYear),
						updateMany: vi.fn().mockResolvedValue({ count: 0 }),
					},
					school: { update: vi.fn().mockResolvedValue({}) },
				};
				return await fn(tx);
			});

			const result = await service.setupAcademicStructure(schoolId, input);

			expect(repo.transaction).toHaveBeenCalled();
			expect(repo.transaction).toHaveBeenCalled();
			expect(result).toEqual({
				success: true,
				message: "Academic structure saved",
				data: mockAcademicYear,
			});
		});
	});

	describe("setupClasses", () => {
		it("should setup grades and sections successfully", async () => {
			const schoolId = "school-1";
			const input = {
				grades: [{ name: "Grade 1", level: 1, sections: ["A", "B"] }],
			};

			vi.spyOn(repo, "transaction").mockImplementation(async (fn: any) => {
				const tx = {
					class: { create: vi.fn().mockResolvedValue({}) },
					school: { update: vi.fn().mockResolvedValue({}) },
					subject: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
				};
				return await fn(tx);
			});

			const result = await service.setupClasses(schoolId, input);

			expect(repo.transaction).toHaveBeenCalled();
			expect(result.success).toBe(true);
			expect(result.message).toBe("Classes configured successfully");
			expect(result.data).toBeNull();
		});

		it("should setup default subjects successfully when provided", async () => {
			const schoolId = "school-1";
			const input = {
				grades: [{ name: "Grade 1", level: 1, sections: ["A", "B"] }],
				defaultSubjects: ["Math", "Science"],
			};

			const mockCreateMany = vi.fn().mockResolvedValue({ count: 2 });

			vi.spyOn(repo, "transaction").mockImplementation(async (fn: any) => {
				const tx = {
					class: { create: vi.fn().mockResolvedValue({}) },
					school: { update: vi.fn().mockResolvedValue({}) },
					subject: { createMany: mockCreateMany },
				};
				return await fn(tx);
			});

			const result = await service.setupClasses(schoolId, input);

			expect(repo.transaction).toHaveBeenCalled();
			expect(mockCreateMany).toHaveBeenCalledWith({
				data: [
					{ name: "Math", schoolId },
					{ name: "Science", schoolId },
				],
				skipDuplicates: true,
			});
			expect(result.success).toBe(true);
		});
	});

	describe("inviteStaff", () => {
		it("creates a teacher per email and completes onboarding", async () => {
			const staff = { create: vi.fn().mockResolvedValue({}) };
			service = new OnboardingService(repo, staff);
			vi.spyOn(repo, "findSchoolById").mockResolvedValue({ id: "s1" } as any);
			vi.spyOn(repo, "updateSchoolStatus").mockResolvedValue({} as any);

			const result = await service.inviteStaff("s1", [
				"anita.rao@test.com",
				"ANITA.RAO@test.com",
				"b@test.com",
			]);

			// Duplicates (any case) are invited once.
			expect(staff.create).toHaveBeenCalledTimes(2);
			expect(staff.create).toHaveBeenCalledWith("s1", {
				name: "Anita Rao",
				email: "anita.rao@test.com",
			});
			expect(repo.updateSchoolStatus).toHaveBeenCalledWith("s1", "COMPLETED");
			expect(result.message).toBe("Setup complete. 2 teachers invited");
		});

		it("skips emails that already have an account", async () => {
			const staff = {
				create: vi
					.fn()
					.mockRejectedValueOnce(new ConflictError("taken"))
					.mockResolvedValue({}),
			};
			service = new OnboardingService(repo, staff);
			vi.spyOn(repo, "findSchoolById").mockResolvedValue({ id: "s1" } as any);
			vi.spyOn(repo, "updateSchoolStatus").mockResolvedValue({} as any);

			const result = await service.inviteStaff("s1", ["a@x.com", "c@x.com"]);
			expect(result.message).toBe(
				"Setup complete. 1 teacher invited. skipped (already have an account): a@x.com",
			);
		});

		it("completes with no emails", async () => {
			vi.spyOn(repo, "findSchoolById").mockResolvedValue({ id: "s1" } as any);
			vi.spyOn(repo, "updateSchoolStatus").mockResolvedValue({} as any);
			const result = await service.inviteStaff("s1", []);
			expect(result.message).toBe("Setup complete");
		});

		it("should throw NotFoundError if school does not exist", async () => {
			vi.spyOn(repo, "findSchoolById").mockResolvedValue(null);
			await expect(service.inviteStaff("none", ["a@b.com"])).rejects.toThrow(
				NotFoundError,
			);
		});

		it.each([
			["anita.rao@x.com", "Anita Rao"],
			["j_smith-2@x.com", "J Smith"],
			["123@x.com", "Teacher"],
		])("nameFromEmail(%s) is %s", (email, name) => {
			expect(nameFromEmail(email)).toBe(name);
		});
	});
});
