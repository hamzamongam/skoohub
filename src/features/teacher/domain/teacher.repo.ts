import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

const teacherSelect = {
	id: true,
	isActive: true,
	user: {
		select: {
			id: true,
			name: true,
			email: true,
			image: true,
			emailVerified: true,
		},
	},
	classTeacherOf: { select: { id: true, name: true } },
	_count: { select: { classSubjects: true } },
} satisfies Prisma.TeacherSelect;

export type TeacherRow = Prisma.TeacherGetPayload<{
	select: typeof teacherSelect;
}>;

/** Ban reason this app sets when a school deactivates a teacher. */
export const SCHOOL_DEACTIVATION_REASON = "Deactivated by school";

/**
 * Teacher rows whose account is still a teacher. A super admin can move a
 * teacher to another role; the old row stays, but the school must no longer
 * manage that account (password, name, sign-in).
 */
const stillTeacher = {
	user: { role: "teacher" },
} satisfies Prisma.TeacherWhereInput;

/** Teachers of one school (every query is scoped by schoolId). */
export class TeacherRepository {
	constructor(private readonly prisma: PrismaClient) {}

	list(schoolId: string) {
		return this.prisma.teacher.findMany({
			where: { schoolId, ...stillTeacher },
			select: teacherSelect,
			orderBy: { user: { name: "asc" } },
		});
	}

	findById(schoolId: string, id: string) {
		return this.prisma.teacher.findFirst({
			where: { id, schoolId, ...stillTeacher },
			select: teacherSelect,
		});
	}

	create(schoolId: string, userId: string) {
		return this.prisma.teacher.create({
			data: { schoolId, userId },
			select: teacherSelect,
		});
	}

	async emailExists(email: string) {
		const user = await this.prisma.user.findFirst({
			where: { email: { equals: email, mode: "insensitive" } },
			select: { id: true },
		});
		return user !== null;
	}

	/** Removes an account whose teacher record couldn't be created. */
	async deleteUser(userId: string) {
		await this.prisma.user.delete({ where: { id: userId } });
	}

	async rename(userId: string, name: string) {
		await this.prisma.user.update({ where: { id: userId }, data: { name } });
	}

	/**
	 * After the admin sets a password: the account counts as set up (they
	 * can sign in without the invitation) and old sessions end.
	 */
	async afterPasswordSet(userId: string) {
		await this.prisma.$transaction([
			this.prisma.user.update({
				where: { id: userId },
				data: { emailVerified: true },
			}),
			this.prisma.session.deleteMany({ where: { userId } }),
		]);
	}

	/**
	 * Turns a teacher on or off. Off also blocks sign-in (Better Auth refuses
	 * banned users) and ends their sessions. Only the school's own ban is
	 * touched: a ban a super admin placed is neither overwritten on
	 * deactivate nor lifted on reactivate.
	 */
	setActive(id: string, userId: string, isActive: boolean) {
		return this.prisma.$transaction(async (tx) => {
			if (isActive) {
				await tx.user.updateMany({
					where: { id: userId, banReason: SCHOOL_DEACTIVATION_REASON },
					data: { banned: false, banReason: null, banExpires: null },
				});
			} else {
				await tx.user.updateMany({
					// banned is nullable, so match false and null explicitly.
					where: { id: userId, OR: [{ banned: false }, { banned: null }] },
					data: { banned: true, banReason: SCHOOL_DEACTIVATION_REASON },
				});
			}
			if (!isActive) await tx.session.deleteMany({ where: { userId } });
			return tx.teacher.update({
				where: { id },
				data: { isActive },
				select: teacherSelect,
			});
		});
	}
}
