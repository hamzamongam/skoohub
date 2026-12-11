import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES, STAFF_ROLES } from "@/config/roles";
import { withTeachingScope } from "@/features/teacher/domain/teaching.scope";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { examContract } from "./exam.contract";
import { examService } from "./exam.module";

// Staff read exams and record scores; only school admins set them up.
const os = implement(examContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool);
const staff = os.use(withTeachingScope);
const admin = os.use(requireRole(...SCHOOL_ADMIN_ROLES));

export const examRouter = os.router({
	create: admin.create.handler(async ({ input, context }) =>
		toSuccessResponse(await examService.createExam(context.schoolId, input)),
	),
	list: os.list.handler(async ({ context }) =>
		toSuccessResponse(await examService.listExams(context.schoolId)),
	),
	listAcademicYears: os.listAcademicYears.handler(async ({ context }) =>
		toSuccessResponse(await examService.listAcademicYears(context.schoolId)),
	),
	listSubjects: os.listSubjects.handler(async ({ context }) =>
		toSuccessResponse(await examService.listSubjects(context.schoolId)),
	),
	configureSubjects: admin.configureSubjects.handler(
		async ({ input, context }) =>
			toSuccessResponse(
				await examService.configureSubjects(context.schoolId, input),
			),
	),
	getSubjects: staff.getSubjects.handler(async ({ input, context }) =>
		toSuccessResponse(
			await examService.getSubjects(context.schoolId, input, context.scope),
		),
	),
	recordScores: staff.recordScores.handler(({ input, context }) =>
		examService.recordScores(context.schoolId, input, context.scope),
	),
	getScores: staff.getScores.handler(async ({ input, context }) =>
		toSuccessResponse(
			await examService.getScores(context.schoolId, input, context.scope),
		),
	),
	getStudentReportCard: staff.getStudentReportCard.handler(
		async ({ input, context }) =>
			toSuccessResponse(
				await examService.getStudentReportCard(
					context.schoolId,
					input,
					context.scope,
				),
			),
	),
	createAcademicYear: admin.createAcademicYear.handler(
		async ({ input, context }) =>
			toSuccessResponse(
				await examService.createAcademicYear(context.schoolId, input),
			),
	),
	updateAcademicYear: admin.updateAcademicYear.handler(
		async ({ input, context }) =>
			toSuccessResponse(
				await examService.updateAcademicYear(context.schoolId, input),
			),
	),
});
