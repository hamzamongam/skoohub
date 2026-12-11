import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

export class ExamRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Creates a new exam event.
	 */
	async createExam(data: {
		name: string;
		schoolId: string;
		academicYearId: string;
		termId?: string | null;
	}) {
		return await this.prisma.exam.create({
			data: {
				name: data.name,
				schoolId: data.schoolId,
				academicYearId: data.academicYearId,
				termId: data.termId ?? null,
			},
		});
	}

	/**
	 * Fetches all exams for a school.
	 */
	async findExamsBySchool(schoolId: string) {
		return await this.prisma.exam.findMany({
			where: { schoolId },
			orderBy: { createdAt: "desc" },
		});
	}

	/**
	 * Fetches an exam by its ID.
	 */
	async findExamById(id: string) {
		return await this.prisma.exam.findUnique({
			where: { id },
		});
	}

	/**
	 * Configures subject setup (max marks, passing marks, date) for an exam class.
	 */
	async configureExamSubjects(
		examId: string,
		classId: string,
		subjects: {
			subjectId: string;
			maxMarks: number;
			passingMarks: number;
			examDate?: Date | null;
		}[],
	) {
		return await this.prisma.$transaction(
			subjects.map((sub) =>
				this.prisma.examSubject.upsert({
					where: {
						examId_classId_subjectId: {
							examId,
							classId,
							subjectId: sub.subjectId,
						},
					},
					update: {
						maxMarks: sub.maxMarks,
						passingMarks: sub.passingMarks,
						examDate: sub.examDate ?? null,
					},
					create: {
						examId,
						classId,
						subjectId: sub.subjectId,
						maxMarks: sub.maxMarks,
						passingMarks: sub.passingMarks,
						examDate: sub.examDate ?? null,
					},
				}),
			),
		);
	}

	/**
	 * Fetches configured subjects for a class in an exam.
	 */
	async findExamSubjects(examId: string, classId: string) {
		return await this.prisma.examSubject.findMany({
			where: { examId, classId },
			include: {
				subject: true,
			},
		});
	}

	/**
	 * Fetches an ExamSubject by ID.
	 */
	async findExamSubjectById(id: string) {
		return await this.prisma.examSubject.findUnique({
			where: { id },
			include: {
				exam: true,
				class: true,
			},
		});
	}

	/**
	 * Batch records or updates exam scores for students.
	 */
	async recordScores(
		examSubjectId: string,
		scores: {
			studentId: string;
			marksObtained: number;
			remarks?: string | null;
		}[],
	) {
		return await this.prisma.$transaction(
			scores.map((score) =>
				this.prisma.examScore.upsert({
					where: {
						examSubjectId_studentId: {
							examSubjectId,
							studentId: score.studentId,
						},
					},
					update: {
						marksObtained: score.marksObtained,
						remarks: score.remarks ?? null,
					},
					create: {
						examSubjectId,
						studentId: score.studentId,
						marksObtained: score.marksObtained,
						remarks: score.remarks ?? null,
					},
				}),
			),
		);
	}

	/**
	 * Fetches all student records in a class, including their score for a specific exam subject.
	 */
	async findScoresByExamSubject(examSubjectId: string) {
		const examSubject = await this.prisma.examSubject.findUnique({
			where: { id: examSubjectId },
			select: { classId: true },
		});
		if (!examSubject) return [];

		return await this.prisma.studentProfile.findMany({
			where: { classId: examSubject.classId },
			include: {
				user: true,
				examScores: {
					where: { examSubjectId },
				},
			},
			orderBy: { rollNumber: "asc" },
		});
	}

	/**
	 * Fetches all scored papers for a student in a specific academic year.
	 */
	async findStudentScoresInAcademicYear(
		studentId: string,
		academicYearId: string,
	) {
		return await this.prisma.examScore.findMany({
			where: {
				studentId,
				examSubject: {
					exam: {
						academicYearId,
					},
				},
			},
			include: {
				examSubject: {
					include: {
						exam: true,
						subject: true,
						class: true,
					},
				},
				student: {
					include: {
						user: true,
						class: true,
					},
				},
			},
		});
	}

	/**
	 * Fetches an academic year with its name/active grading system by ID.
	 */
	async findAcademicYearById(id: string) {
		return await this.prisma.academicYear.findUnique({
			where: { id },
		});
	}

	/**
	 * Fetches all academic years for a school.
	 */
	async findAcademicYearsBySchool(schoolId: string) {
		return await this.prisma.academicYear.findMany({
			where: { schoolId },
			orderBy: { startDate: "desc" },
		});
	}

	/**
	 * Creates a new academic year, deactivating existing ones if set to active.
	 */
	async createAcademicYear(
		schoolId: string,
		data: {
			name: string;
			startDate: Date;
			endDate: Date;
			isActive: boolean;
			gradingSystem: any;
		},
	) {
		return await this.prisma.$transaction(async (tx) => {
			if (data.isActive) {
				await tx.academicYear.updateMany({
					where: { schoolId, isActive: true },
					data: { isActive: false },
				});
			}
			return await tx.academicYear.create({
				data: {
					name: data.name,
					startDate: data.startDate,
					endDate: data.endDate,
					isActive: data.isActive,
					gradingSystem: data.gradingSystem,
					schoolId,
				},
			});
		});
	}

	/**
	 * Updates an academic year, deactivating other active ones if this one becomes active.
	 */
	async updateAcademicYear(
		schoolId: string,
		id: string,
		data: {
			name?: string;
			startDate?: Date;
			endDate?: Date;
			isActive?: boolean;
			gradingSystem?: any;
		},
	) {
		return await this.prisma.$transaction(async (tx) => {
			if (data.isActive) {
				await tx.academicYear.updateMany({
					where: { schoolId, id: { not: id }, isActive: true },
					data: { isActive: false },
				});
			}
			return await tx.academicYear.update({
				where: { id },
				data,
			});
		});
	}

	/** The school's subjects (managed on the Subjects page). */
	async findSubjects(schoolId: string) {
		return await this.prisma.subject.findMany({
			where: { schoolId },
			orderBy: { name: "asc" },
		});
	}

	// --- Ownership checks: ids from the client must belong to the caller's school.

	/** True when the class exists and belongs to the given school. */
	async classBelongsToSchool(classId: string, schoolId: string) {
		const count = await this.prisma.class.count({
			where: { id: classId, schoolId },
		});
		return count > 0;
	}

	/** True when every subject id exists and belongs to the given school. */
	async subjectsBelongToSchool(subjectIds: string[], schoolId: string) {
		const unique = [...new Set(subjectIds)];
		const count = await this.prisma.subject.count({
			where: { id: { in: unique }, schoolId },
		});
		return count === unique.length;
	}

	/** True when the term exists and is part of the given academic year. */
	async termBelongsToAcademicYear(termId: string, academicYearId: string) {
		const count = await this.prisma.term.count({
			where: { id: termId, academicYearId },
		});
		return count > 0;
	}

	/** True when every student profile id is enrolled in the given class. */
	async studentsInClass(studentIds: string[], classId: string) {
		const unique = [...new Set(studentIds)];
		const count = await this.prisma.studentProfile.count({
			where: { id: { in: unique }, classId },
		});
		return count === unique.length;
	}

	/** The student's class, or null when the student isn't in this school. */
	findStudentInSchool(studentId: string, schoolId: string) {
		return this.prisma.studentProfile.findFirst({
			where: { id: studentId, user: { schoolId } },
			select: { classId: true },
		});
	}
}
