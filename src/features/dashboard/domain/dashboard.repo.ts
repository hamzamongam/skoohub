import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

const PRESENT = { in: ["PRESENT", "LATE"] as ("PRESENT" | "LATE")[] };

/** Read-only queries for the dashboards (every one scoped to a school or user). */
export class DashboardRepository {
	constructor(private readonly prisma: PrismaClient) {}

	school(schoolId: string) {
		return this.prisma.school.findUnique({
			where: { id: schoolId },
			select: { name: true },
		});
	}

	currentSession(schoolId: string) {
		return this.prisma.academicYear.findFirst({
			where: { schoolId, isActive: true },
			select: { name: true },
		});
	}

	countSessions(schoolId: string) {
		return this.prisma.academicYear.count({ where: { schoolId } });
	}

	countStudents(schoolId: string, since?: Date) {
		return this.prisma.studentProfile.count({
			where: {
				isActive: true,
				user: { schoolId },
				...(since ? { createdAt: { gte: since } } : {}),
			},
		});
	}

	countTeachers(schoolId: string, invitePending: boolean) {
		return this.prisma.teacher.count({
			where: {
				schoolId,
				isActive: true,
				user: { emailVerified: !invitePending },
			},
		});
	}

	countClasses(schoolId: string, withoutClassTeacher = false) {
		return this.prisma.class.count({
			where: {
				schoolId,
				...(withoutClassTeacher ? { classTeacherId: null } : {}),
			},
		});
	}

	countSubjects(schoolId: string) {
		return this.prisma.subject.count({ where: { schoolId } });
	}

	countFeeCategories(schoolId: string) {
		return this.prisma.feeCategory.count({ where: { schoolId } });
	}

	/** Attendance per day (and status group) from `from` to `to` inclusive. */
	attendanceByDay(
		where: { schoolId?: string; classId?: string },
		from: Date,
		to: Date,
	) {
		return this.prisma.attendance.groupBy({
			by: ["date", "status"],
			where: {
				date: { gte: from, lte: to },
				...(where.classId
					? { classId: where.classId }
					: { class: { schoolId: where.schoolId } }),
			},
			_count: { _all: true },
		});
	}

	/** Invoice totals and payments (for fee figures). */
	invoices(schoolId: string) {
		return this.prisma.invoice.findMany({
			where: { schoolId },
			select: {
				status: true,
				dueDate: true,
				items: { select: { amount: true } },
				payments: { select: { amount: true } },
			},
		});
	}

	recentStudents(schoolId: string, take: number) {
		return this.prisma.studentProfile.findMany({
			where: { user: { schoolId } },
			orderBy: { createdAt: "desc" },
			take,
			select: {
				createdAt: true,
				user: { select: { name: true } },
				class: { select: { name: true } },
			},
		});
	}

	recentTeachers(schoolId: string, take: number) {
		return this.prisma.teacher.findMany({
			where: { schoolId },
			orderBy: { user: { createdAt: "desc" } },
			take,
			select: { user: { select: { name: true, createdAt: true } } },
		});
	}

	recentPayments(schoolId: string, take: number) {
		return this.prisma.payment.findMany({
			where: { invoice: { schoolId } },
			orderBy: { createdAt: "desc" },
			take,
			select: {
				amount: true,
				createdAt: true,
				invoice: {
					select: {
						invoiceNumber: true,
						student: { select: { user: { select: { name: true } } } },
					},
				},
			},
		});
	}

	recentExams(schoolId: string, take: number) {
		return this.prisma.exam.findMany({
			where: { schoolId },
			orderBy: { createdAt: "desc" },
			take,
			select: { id: true, name: true, createdAt: true },
		});
	}

	teacherByUser(userId: string, schoolId: string) {
		return this.prisma.teacher.findFirst({
			where: { userId, schoolId },
			select: {
				classTeacherOf: {
					select: {
						id: true,
						name: true,
						_count: { select: { students: true } },
					},
				},
				classSubjects: {
					select: {
						class: { select: { id: true, name: true } },
						subject: { select: { name: true } },
					},
					orderBy: { class: { name: "asc" } },
				},
			},
		});
	}

	countStudentsInClasses(classIds: string[]) {
		return this.prisma.studentProfile.count({
			where: { classId: { in: classIds }, isActive: true },
		});
	}

	studentByUser(userId: string) {
		return this.prisma.studentProfile.findUnique({
			where: { userId },
			select: {
				id: true,
				class: { select: { name: true } },
			},
		});
	}

	countStudentAttendance(studentId: string, presentOnly: boolean) {
		return this.prisma.attendance.count({
			where: { studentId, ...(presentOnly ? { status: PRESENT } : {}) },
		});
	}

	studentResults(studentId: string, take: number) {
		return this.prisma.examScore.findMany({
			where: { studentId },
			orderBy: { createdAt: "desc" },
			take,
			select: {
				marksObtained: true,
				examSubject: {
					select: {
						maxMarks: true,
						passingMarks: true,
						exam: { select: { name: true } },
						subject: { select: { name: true } },
					},
				},
			},
		});
	}

	studentInvoices(studentId: string) {
		return this.prisma.invoice.findMany({
			where: { studentId, status: { not: "PAID" } },
			orderBy: { dueDate: "asc" },
			select: {
				invoiceNumber: true,
				dueDate: true,
				items: { select: { amount: true } },
				payments: { select: { amount: true } },
			},
		});
	}
}
