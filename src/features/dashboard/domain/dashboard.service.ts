import "server-only";
import { addDaysIso, isoDateToUtc, todayIso } from "@/lib/dates";
import { NotFoundError } from "@/server/errors";
import type { DashboardRepository } from "./dashboard.repo";
import type {
	TSchoolOverview,
	TStudentOverview,
	TTeacherOverview,
} from "./dashboard.schema";

type AttendanceGroup = {
	date: Date;
	status: string;
	_count: { _all: number };
};
type Money = { items: { amount: number }[]; payments: { amount: number }[] };

const isPresent = (status: string) => status === "PRESENT" || status === "LATE";
const sum = (values: { amount: number }[]) =>
	values.reduce((total, v) => total + v.amount, 0);
/** Rounds money to paise so float sums don't show 0.30000000000000004. */
const money = (n: number) => Math.round(n * 100) / 100;

/** Present and marked counts per day, for each day from `from` (7 days). */
export function attendanceDays(
	groups: AttendanceGroup[],
	from: string,
	days: number,
) {
	return Array.from({ length: days }, (_, i) => {
		const date = addDaysIso(from, i);
		const rows = groups.filter(
			(g) => g.date.toISOString().slice(0, 10) === date,
		);
		return {
			date,
			marked: rows.reduce((n, g) => n + g._count._all, 0),
			present: rows
				.filter((g) => isPresent(g.status))
				.reduce((n, g) => n + g._count._all, 0),
		};
	});
}

/** Invoiced, collected and outstanding totals; overdue = unpaid past due. */
export function feeTotals(
	invoices: (Money & { status: string; dueDate: Date })[],
	today: string,
) {
	let invoiced = 0;
	let collected = 0;
	let overdueInvoices = 0;
	for (const invoice of invoices) {
		const total = sum(invoice.items);
		const paid = sum(invoice.payments);
		invoiced += total;
		collected += paid;
		const due = invoice.dueDate.toISOString().slice(0, 10);
		if (paid < total && due < today) overdueInvoices++;
	}
	return {
		invoiced: money(invoiced),
		collected: money(collected),
		outstanding: money(Math.max(invoiced - collected, 0)),
		overdueInvoices,
	};
}

/** Dashboard overviews. Each reads only the caller's school or own records. */
export class DashboardService {
	constructor(private repo: DashboardRepository) {}

	async school(schoolId: string, now = new Date()): Promise<TSchoolOverview> {
		const today = todayIso(now);
		const weekStart = addDaysIso(today, -6);
		const monthStart = isoDateToUtc(`${today.slice(0, 7)}-01`);
		const r = this.repo;

		const [
			school,
			session,
			sessions,
			students,
			newStudents,
			teachers,
			pendingTeachers,
			classes,
			classesWithoutTeacher,
			subjects,
			feeCategories,
			attendance,
			invoices,
			recentStudents,
			recentTeachers,
			recentPayments,
			recentExams,
		] = await Promise.all([
			r.school(schoolId),
			r.currentSession(schoolId),
			r.countSessions(schoolId),
			r.countStudents(schoolId),
			r.countStudents(schoolId, monthStart),
			r.countTeachers(schoolId, false),
			r.countTeachers(schoolId, true),
			r.countClasses(schoolId),
			r.countClasses(schoolId, true),
			r.countSubjects(schoolId),
			r.countFeeCategories(schoolId),
			r.attendanceByDay(
				{ schoolId },
				isoDateToUtc(weekStart),
				isoDateToUtc(today),
			),
			r.invoices(schoolId),
			r.recentStudents(schoolId, 5),
			r.recentTeachers(schoolId, 5),
			r.recentPayments(schoolId, 5),
			r.recentExams(schoolId, 5),
		]);
		if (!school) throw new NotFoundError("School not found");

		const week = attendanceDays(attendance, weekStart, 7);
		const recent: TSchoolOverview["recent"] = [
			...recentStudents.map((s) => ({
				kind: "student" as const,
				title: "Student admitted",
				detail: s.class ? `${s.user.name} · ${s.class.name}` : s.user.name,
				at: s.createdAt.toISOString(),
			})),
			...recentTeachers.map((t) => ({
				kind: "teacher" as const,
				title: "Teacher added",
				detail: t.user.name,
				at: t.user.createdAt.toISOString(),
			})),
			...recentPayments.map((p) => ({
				kind: "payment" as const,
				title: "Payment recorded",
				detail: `${p.invoice.invoiceNumber} · ${p.invoice.student.user.name}`,
				at: p.createdAt.toISOString(),
			})),
			...recentExams.map((e) => ({
				kind: "exam" as const,
				title: "Exam created",
				detail: e.name,
				at: e.createdAt.toISOString(),
			})),
		]
			.sort((a, b) => b.at.localeCompare(a.at))
			.slice(0, 6);

		return {
			schoolName: school.name,
			currentSession: session?.name ?? null,
			students: { active: students, newThisMonth: newStudents },
			teachers: { active: teachers, invitePending: pendingTeachers },
			classes: { total: classes, withoutClassTeacher: classesWithoutTeacher },
			attendanceToday: {
				marked: week[6].marked,
				present: week[6].present,
			},
			attendanceWeek: week,
			fees: feeTotals(invoices, today),
			setup: {
				session: sessions > 0,
				classes: classes > 0,
				subjects: subjects > 0,
				teachers: teachers + pendingTeachers > 0,
				students: students > 0,
				fees: feeCategories > 0,
			},
			recent,
		};
	}

	async teacher(
		userId: string,
		schoolId: string,
		now = new Date(),
	): Promise<TTeacherOverview> {
		const today = isoDateToUtc(todayIso(now));
		const [teacher, recentExams] = await Promise.all([
			this.repo.teacherByUser(userId, schoolId),
			this.repo.recentExams(schoolId, 5),
		]);
		const exams = recentExams.map((e) => ({
			id: e.id,
			name: e.name,
			createdAt: e.createdAt.toISOString(),
		}));
		// A teacher account without its teacher record (shouldn't happen).
		if (!teacher)
			return {
				classTeacherOf: null,
				assignments: [],
				studentCount: 0,
				recentExams: exams,
			};

		const lead = teacher.classTeacherOf;
		const classIds = [
			...new Set([
				...(lead ? [lead.id] : []),
				...teacher.classSubjects.map((cs) => cs.class.id),
			]),
		];
		const [studentCount, todayGroups] = await Promise.all([
			this.repo.countStudentsInClasses(classIds),
			lead
				? this.repo.attendanceByDay({ classId: lead.id }, today, today)
				: Promise.resolve([]),
		]);
		const [day] = attendanceDays(todayGroups, todayIso(now), 1);

		return {
			classTeacherOf: lead
				? {
						id: lead.id,
						name: lead.name,
						students: lead._count.students,
						attendanceToday: { marked: day.marked, present: day.present },
					}
				: null,
			assignments: teacher.classSubjects.map((cs) => ({
				classId: cs.class.id,
				className: cs.class.name,
				subject: cs.subject.name,
			})),
			studentCount,
			recentExams: exams,
		};
	}

	async student(userId: string, now = new Date()): Promise<TStudentOverview> {
		const student = await this.repo.studentByUser(userId);
		if (!student)
			return {
				className: null,
				attendance: { present: 0, marked: 0 },
				results: [],
				fees: { outstanding: 0, nextDue: null },
			};

		const [present, marked, scores, invoices] = await Promise.all([
			this.repo.countStudentAttendance(student.id, true),
			this.repo.countStudentAttendance(student.id, false),
			this.repo.studentResults(student.id, 6),
			this.repo.studentInvoices(student.id),
		]);

		const open = invoices
			.map((invoice) => ({
				invoiceNumber: invoice.invoiceNumber,
				dueDate: invoice.dueDate.toISOString().slice(0, 10),
				balance: money(sum(invoice.items) - sum(invoice.payments)),
			}))
			.filter((invoice) => invoice.balance > 0);
		const today = todayIso(now);

		return {
			className: student.class?.name ?? null,
			attendance: { present, marked },
			results: scores.map((s) => ({
				exam: s.examSubject.exam.name,
				subject: s.examSubject.subject.name,
				marks: s.marksObtained,
				maxMarks: s.examSubject.maxMarks,
				passed: s.marksObtained >= s.examSubject.passingMarks,
			})),
			fees: {
				outstanding: money(open.reduce((n, i) => n + i.balance, 0)),
				// Earliest due first (the list is sorted by due date); overdue ones too.
				nextDue: open.find((i) => i.dueDate >= today) ?? open[0] ?? null,
			},
		};
	}
}
