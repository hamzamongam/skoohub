import "server-only";
import type { AttendanceStatus, PrismaClient } from "@/generated/prisma/client";

export class AttendanceRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Batch upserts attendance records for a class on a specific date.
	 */
	async markAttendance(
		classId: string,
		date: Date,
		records: {
			studentId: string;
			status: AttendanceStatus;
			remarks?: string | null;
		}[],
	) {
		return await this.prisma.$transaction(
			records.map((record) =>
				this.prisma.attendance.upsert({
					where: {
						studentId_date: {
							studentId: record.studentId,
							date,
						},
					},
					update: {
						status: record.status,
						remarks: record.remarks ?? null,
					},
					create: {
						studentId: record.studentId,
						classId,
						date,
						status: record.status,
						remarks: record.remarks ?? null,
					},
				}),
			),
		);
	}

	/**
	 * Fetches all student profiles registered in a given class.
	 */
	async findStudentsByClass(classId: string) {
		return await this.prisma.studentProfile.findMany({
			where: { classId },
			include: {
				user: true,
			},
			orderBy: {
				rollNumber: "asc",
			},
		});
	}

	/**
	 * Fetches existing attendance records for a class on a specific date.
	 */
	async findAttendanceByClassAndDate(classId: string, date: Date) {
		return await this.prisma.attendance.findMany({
			where: {
				classId,
				date,
			},
			include: {
				student: {
					include: {
						user: true,
					},
				},
			},
		});
	}

	/**
	 * Fetches all attendance records for a single student.
	 */
	async findAttendanceByStudent(studentId: string) {
		return await this.prisma.attendance.findMany({
			where: { studentId },
			orderBy: { date: "desc" },
		});
	}

	/** True when the class exists and belongs to the given school. */
	async classBelongsToSchool(classId: string, schoolId: string) {
		const count = await this.prisma.class.count({
			where: { id: classId, schoolId },
		});
		return count > 0;
	}

	/** True when the student profile exists and its user belongs to the given school. */
	/** The student's class, or null when the student isn't in this school. */
	findStudentInSchool(studentId: string, schoolId: string) {
		return this.prisma.studentProfile.findFirst({
			where: { id: studentId, user: { schoolId } },
			select: { classId: true },
		});
	}

	/**
	 * Executes operations inside a transaction.
	 */
	async transaction<T>(fn: (tx: any) => Promise<T>): Promise<T> {
		return await this.prisma.$transaction(fn);
	}
}
