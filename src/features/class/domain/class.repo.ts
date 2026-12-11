import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export class ClassRepository {
	constructor(private readonly prisma: PrismaClient) {}

	async create(data: Prisma.ClassUncheckedCreateInput) {
		return this.prisma.class.create({
			data,
			include: {
				classTeacher: {
					include: {
						user: true,
					},
				},
				_count: {
					select: {
						students: true,
					},
				},
			},
		});
	}

	async update(id: string, data: Prisma.ClassUncheckedUpdateInput) {
		return this.prisma.class.update({
			where: { id },
			data,
			include: {
				classTeacher: {
					include: {
						user: true,
					},
				},
				_count: {
					select: {
						students: true,
					},
				},
			},
		});
	}

	async delete(id: string) {
		return this.prisma.class.delete({
			where: { id },
		});
	}

	async findById(id: string) {
		return this.prisma.class.findUnique({
			where: { id },
			include: {
				classTeacher: {
					include: {
						user: true,
					},
				},
				_count: {
					select: {
						students: true,
					},
				},
			},
		});
	}

	/** The school's classes; `ids` limits them (a teacher's own classes). */
	async listBySchoolId(schoolId: string, ids?: string[] | null) {
		return this.prisma.class.findMany({
			where: { schoolId, ...(ids ? { id: { in: ids } } : {}) },
			orderBy: { grade: "asc" }, // You might want to sort by grade level logic later
			include: {
				classTeacher: {
					include: {
						user: true,
					},
				},
				_count: {
					select: {
						students: true,
					},
				},
			},
		});
	}

	/**
	 * A teacher of this school, with the class they're already class teacher
	 * of (a teacher can be class teacher of one class only).
	 */
	findTeacher(teacherId: string, schoolId: string) {
		return this.prisma.teacher.findFirst({
			where: { id: teacherId, schoolId },
			select: {
				id: true,
				isActive: true,
				user: { select: { name: true } },
				classTeacherOf: { select: { id: true, name: true } },
			},
		});
	}

	findSubject(subjectId: string, schoolId: string) {
		return this.prisma.subject.findFirst({
			where: { id: subjectId, schoolId },
			select: { id: true, name: true },
		});
	}

	/** Who teaches what in a class. */
	listAssignments(classId: string) {
		return this.prisma.classSubject.findMany({
			where: { classId },
			select: {
				subject: { select: { id: true, name: true } },
				teacher: {
					select: {
						id: true,
						isActive: true,
						user: { select: { name: true } },
					},
				},
			},
			orderBy: { subject: { name: "asc" } },
		});
	}

	/** One teacher per subject per class: replaces any earlier assignment. */
	async assign(classId: string, subjectId: string, teacherId: string) {
		await this.prisma.$transaction([
			this.prisma.classSubject.deleteMany({ where: { classId, subjectId } }),
			this.prisma.classSubject.create({
				data: { classId, subjectId, teacherId },
			}),
		]);
	}

	async unassign(classId: string, subjectId: string) {
		const { count } = await this.prisma.classSubject.deleteMany({
			where: { classId, subjectId },
		});
		return count > 0;
	}
}
