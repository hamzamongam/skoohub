import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { UserRole } from "@/generated/prisma/enums";

/**
 * AuthRepository manages database interactions related to authentication
 * and user-tenant relationship management.
 */
export class AuthRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Links an existing user to a specific school with a designated role.
	 * Internal method used during onboarding or school joining.
	 * @param userId - ID of the user.
	 * @param schoolId - ID of the school (tenant).
	 * @param role - Access role (e.g., 'school_admin', 'teacher').
	 */
	/**
	 * Atomically turns a school-less "user" into a school admin. Returns
	 * false if the account isn't (or is no longer) such a user, e.g. a
	 * parallel request got there first: Postgres re-checks the WHERE after
	 * waiting on the row lock, so only one request can claim it.
	 */
	async claimSchoolAdmin(userId: string) {
		const { count } = await this.prisma.user.updateMany({
			where: { id: userId, role: "user", schoolId: null },
			data: { role: "schoolAdmin" },
		});
		return count === 1;
	}

	/** Undoes claimSchoolAdmin when creating the school failed. */
	async releaseSchoolAdmin(userId: string) {
		await this.prisma.user.updateMany({
			where: { id: userId, role: "schoolAdmin", schoolId: null },
			data: { role: "user" },
		});
	}

	async linkUserToSchool(userId: string, schoolId: string, role: UserRole) {
		return await this.prisma.user.update({
			where: { id: userId },
			data: {
				schoolId,
				role,
			},
		});
	}

	async isUserExisting(email: string) {
		return await this.prisma.user.findUnique({
			where: { email },
		});
	}
}
