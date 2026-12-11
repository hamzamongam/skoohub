import { z } from "zod";

const AttendanceDaySchema = z.object({
	/** "YYYY-MM-DD" in the school's time zone. */
	date: z.string(),
	present: z.number(),
	marked: z.number(),
});

/** School admin overview, all from the school's own data. */
export const SchoolOverviewSchema = z.object({
	schoolName: z.string(),
	currentSession: z.string().nullable(),
	students: z.object({ active: z.number(), newThisMonth: z.number() }),
	teachers: z.object({ active: z.number(), invitePending: z.number() }),
	classes: z.object({ total: z.number(), withoutClassTeacher: z.number() }),
	/** Present = PRESENT or LATE. */
	attendanceToday: z.object({ marked: z.number(), present: z.number() }),
	/** The last 7 days, oldest first. */
	attendanceWeek: z.array(AttendanceDaySchema),
	fees: z.object({
		invoiced: z.number(),
		collected: z.number(),
		outstanding: z.number(),
		overdueInvoices: z.number(),
	}),
	setup: z.object({
		session: z.boolean(),
		classes: z.boolean(),
		subjects: z.boolean(),
		teachers: z.boolean(),
		students: z.boolean(),
		fees: z.boolean(),
	}),
	recent: z.array(
		z.object({
			kind: z.enum(["student", "teacher", "payment", "exam"]),
			title: z.string(),
			detail: z.string(),
			/** ISO timestamp. */
			at: z.string(),
		}),
	),
});

/** Teacher overview: their own classes and subjects. */
export const TeacherOverviewSchema = z.object({
	classTeacherOf: z
		.object({
			id: z.string(),
			name: z.string(),
			students: z.number(),
			attendanceToday: z.object({ marked: z.number(), present: z.number() }),
		})
		.nullable(),
	assignments: z.array(
		z.object({
			classId: z.string(),
			className: z.string(),
			subject: z.string(),
		}),
	),
	/** Distinct students across the classes they teach or lead. */
	studentCount: z.number(),
	recentExams: z.array(
		z.object({ id: z.string(), name: z.string(), createdAt: z.string() }),
	),
});

/** Student overview: their own class, attendance, results and fees. */
export const StudentOverviewSchema = z.object({
	className: z.string().nullable(),
	/** Present = PRESENT or LATE; over all marked days. */
	attendance: z.object({ present: z.number(), marked: z.number() }),
	results: z.array(
		z.object({
			exam: z.string(),
			subject: z.string(),
			marks: z.number(),
			maxMarks: z.number(),
			passed: z.boolean(),
		}),
	),
	fees: z.object({
		outstanding: z.number(),
		nextDue: z
			.object({
				invoiceNumber: z.string(),
				dueDate: z.string(),
				balance: z.number(),
			})
			.nullable(),
	}),
});

export type TSchoolOverview = z.infer<typeof SchoolOverviewSchema>;
export type TTeacherOverview = z.infer<typeof TeacherOverviewSchema>;
export type TStudentOverview = z.infer<typeof StudentOverviewSchema>;
