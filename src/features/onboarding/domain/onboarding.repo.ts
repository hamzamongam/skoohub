import "server-only";
import type {
	OnboardingStatus,
	Prisma,
	PrismaClient,
} from "@/generated/prisma/client";

/**
 * OnboardingRepository handles database interactions for the onboarding flow,
 * including academic structures, classes, and invitations.
 */
export class OnboardingRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Creates a new Academic Year for a school.
	 */
	async createAcademicYear(data: Prisma.AcademicYearCreateInput) {
		return await this.prisma.academicYear.create({
			data,
		});
	}

	/**
	 * Updates the onboarding status of a school.
	 */
	async updateSchoolStatus(schoolId: string, status: OnboardingStatus) {
		return await this.prisma.school.update({
			where: { id: schoolId },
			data: { onboardingStatus: status },
		});
	}

	/**
	 * Creates a new Class.
	 */
	async createClass(data: Prisma.ClassUncheckedCreateInput) {
		return await this.prisma.class.create({
			data,
		});
	}

	/**
	 * Retrieval method for school by ID.
	 */
	async findSchoolById(id: string) {
		return await this.prisma.school.findUnique({
			where: { id },
		});
	}

	/**
	 * Creates a pending invitation for a staff member.
	 */
	async createInvitation(data: Prisma.InvitationCreateInput) {
		return await this.prisma.invitation.create({
			data,
		});
	}

	/**
	 * Executes multiple operations in a single transaction.
	 */
	async transaction<T>(
		fn: (tx: Prisma.TransactionClient) => Promise<T>,
	): Promise<T> {
		return await this.prisma.$transaction(fn);
	}
}
