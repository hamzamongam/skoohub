import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

/** The few queries the auth setup itself needs (Better Auth does the rest). */
export class AuthRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/** Role, school and onboarding status added to every session. */
	findSessionDetails(userId: string) {
		return this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				schoolId: true,
				role: true,
				school: { select: { onboardingStatus: true } },
			},
		});
	}

	markEmailVerified(userId: string) {
		return this.prisma.user.update({
			where: { id: userId },
			data: { emailVerified: true },
		});
	}
}
