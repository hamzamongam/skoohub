import "server-only";
import type { GradingSystem } from "@/generated/prisma/client";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import { logger } from "@/server/logger";
import { toSuccessResponse } from "@/server/orpc/utils";
import type { OnboardingRepository } from "./onboarding.repo";

/**
 * OnboardingService orchestrates the multi-phase setup wizard for new schools.
 */
export class OnboardingService {
	constructor(
		private repo: OnboardingRepository,
		/** Creates teacher accounts (TeacherService); needed by inviteStaff. */
		private staff?: {
			create(
				schoolId: string,
				input: { name: string; email: string },
			): Promise<unknown>;
		},
	) {}

	/**
	 * Phase 1: Academic Structure
	 * Sets up the academic year, terms, and grading system for the school.
	 */
	async setupAcademicStructure(
		schoolId: string,
		input: {
			yearName: string;
			startDate: Date;
			endDate: Date;
			terms: { name: string; startDate: Date; endDate: Date }[];
			gradingSystem: string;
		},
	) {
		logger.info(
			{ schoolId, yearName: input.yearName },
			"Setting up academic structure",
		);

		// 1. Validation: Year dates
		if (input.startDate >= input.endDate) {
			throw new BadRequestError(
				"Academic year start date must be before end date",
			);
		}

		// 2. Validation: Term dates
		for (const term of input.terms) {
			if (term.startDate >= term.endDate) {
				throw new BadRequestError(
					`Term "${term.name}" start date must be before end date`,
				);
			}
			if (term.startDate < input.startDate || term.endDate > input.endDate) {
				throw new BadRequestError(
					`Term "${term.name}" must be within the academic year dates`,
				);
			}
		}

		return await this.repo.transaction(async (tx) => {
			// 3. Deactivate previous active years (if any)
			await tx.academicYear.updateMany({
				where: { schoolId, isActive: true },
				data: { isActive: false },
			});

			// 4. Create Academic Year
			const academicYear = await tx.academicYear.create({
				data: {
					name: input.yearName,
					startDate: input.startDate,
					endDate: input.endDate,
					isActive: true,
					schoolId,
					terms: {
						create: input.terms,
					},
					gradingSystem: input.gradingSystem as GradingSystem,
				},
			});

			return toSuccessResponse(academicYear, "Academic structure saved");
		});
	}

	/**
	 * Phase 2: Class & Section Setup
	 * Creates grade levels and sections. Supports batch creation.
	 */
	async setupClasses(
		schoolId: string,
		input: {
			grades: { name: string; level: number; sections: string[] }[];
			defaultSubjects?: string[];
		},
	) {
		logger.info({ schoolId }, "Setting up classes and sections");

		return await this.repo.transaction(async (tx) => {
			for (const grade of input.grades) {
				for (const section of grade.sections) {
					await tx.class.create({
						data: {
							name: `${grade.name}-${section}`,
							grade: grade.name,
							section: section,
							medium: "English",
							schoolId,
							isActive: true,
						},
					});
				}
			}

			if (input.defaultSubjects && input.defaultSubjects.length > 0) {
				const subjectData = input.defaultSubjects.map((name) => ({
					name,
					schoolId,
				}));
				await tx.subject.createMany({
					data: subjectData,
					skipDuplicates: true,
				});
			}

			return toSuccessResponse(null, "Classes configured successfully");
		});
	}

	/**
	 * Phase 3: Staff. Creates a teacher account for each email (the teacher
	 * gets an invitation to set a password), then completes onboarding.
	 * Emails that already have an account are skipped, not fatal.
	 */
	async inviteStaff(schoolId: string, emails: string[]) {
		logger.info({ schoolId, count: emails.length }, "Inviting staff members");

		const school = await this.repo.findSchoolById(schoolId);
		if (!school) {
			logger.warn(
				{ schoolId },
				"Onboarding failed: school not found during invitation phase",
			);
			throw new NotFoundError("School not found");
		}

		let invited = 0;
		const skipped: string[] = [];
		for (const email of new Set(emails.map((e) => e.trim().toLowerCase()))) {
			if (!this.staff) throw new Error("OnboardingService has no staff");
			try {
				await this.staff.create(schoolId, {
					name: nameFromEmail(email),
					email,
				});
				invited++;
			} catch (err) {
				if (!(err instanceof ConflictError)) throw err;
				skipped.push(email);
			}
		}

		await this.repo.updateSchoolStatus(schoolId, "COMPLETED");
		logger.info(
			{ schoolId, invited, skipped: skipped.length },
			"Onboarding completed",
		);

		const parts = ["Setup complete"];
		if (invited)
			parts.push(`${invited} teacher${invited === 1 ? "" : "s"} invited`);
		if (skipped.length)
			parts.push(`skipped (already have an account): ${skipped.join(", ")}`);
		return toSuccessResponse(null, parts.join(". "));
	}
}

/** "anita.rao@x.com" -> "Anita Rao" (a starting name; the school can change it). */
export function nameFromEmail(email: string) {
	const words = email
		.split("@")[0]
		.split(/[._\-+]+/)
		.filter((w) => /[a-z]/i.test(w))
		.map((w) => w.replace(/[^a-z0-9]/gi, ""))
		.filter(Boolean);
	const name = words
		.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
		.join(" ");
	return name.length >= 2 ? name : "Teacher";
}
