import "server-only";
// student.repo.ts

import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export class StudentRepository {
	constructor(private readonly prisma: PrismaClient) {}

	async create(data: Prisma.StudentProfileUncheckedCreateInput) {
		return this.prisma.studentProfile.create({
			data,
			include: { user: true, class: true },
		});
	}

	async update(
		userId: string,
		data: Prisma.StudentProfileUncheckedUpdateInput & {
			image?: string | null;
			imageKey?: string | null;
			name?: string;
		},
	) {
		// Separate user data from profile data
		const { image, name, imageKey, userId: _u, ...profileData } = data;

		// 1. Update User if needed
		if (name !== undefined || image !== undefined) {
			await this.prisma.user.update({
				where: { id: userId },
				data: {
					name,
					...(image !== undefined && { image }),
				},
			});
		}

		// 2. Update StudentProfile
		return await this.prisma.studentProfile.update({
			where: { userId },
			data: {
				...profileData,
				imageKey,
			},
			include: { user: true, class: true },
		});

		// Return full user with profile
		// return this.findUserById(userId);
	}

	async findStudentById(id: string) {
		return this.prisma.studentProfile.findUnique({
			where: { userId: id },
			include: { user: true, class: true },
		});
	}

	async findByEmail(email: string) {
		return this.prisma.user.findUnique({
			where: { email },
			include: { studentProfile: true },
		});
	}

	async listBySchoolId(
		schoolId: string,
		filters?: { search?: string; classId?: string; status?: string },
		/** Limits to these classes (a teacher's own); null = whole school. */
		classIds: string[] | null = null,
	) {
		const where: Prisma.StudentProfileWhereInput = {
			user: {
				schoolId,
				role: "student",
				...(filters?.status && filters.status !== "all"
					? { isActive: filters.status === "active" }
					: {}),
				...(filters?.search
					? {
							OR: [
								{ name: { contains: filters.search, mode: "insensitive" } },
								{ email: { contains: filters.search, mode: "insensitive" } },
							],
						}
					: {}),
			},
			AND: [
				filters?.classId && filters.classId !== "all"
					? { classId: filters.classId }
					: {},
				classIds ? { classId: { in: classIds } } : {},
			],
		};

		return this.prisma.studentProfile.findMany({
			where,
			orderBy: { user: { createdAt: "desc" } },
			include: { user: true, class: true },
		});
	}

	async classBelongsToSchool(classId: string, schoolId: string) {
		const count = await this.prisma.class.count({
			where: { id: classId, schoolId },
		});
		return count > 0;
	}

	async deleteUser(id: string) {
		return this.prisma.user.delete({
			where: { id },
		});
	}
}
