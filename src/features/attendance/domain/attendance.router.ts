import "server-only";
import { implement } from "@orpc/server";
import { STAFF_ROLES } from "@/config/roles";
import { withTeachingScope } from "@/features/teacher/domain/teaching.scope";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { attendanceContract } from "./attendance.contract";
import { attendanceService } from "./attendance.module";

// School staff only, always scoped to the caller's school (context.schoolId).
const os = implement(attendanceContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool)
	.use(withTeachingScope);

export const attendanceRouter = os.router({
	mark: os.mark.handler(({ input, context }) =>
		attendanceService.mark(
			context.schoolId,
			input.classId,
			input.date,
			input.records,
			context.scope,
		),
	),
	get: os.get.handler(async ({ input, context }) =>
		toSuccessResponse(
			await attendanceService.get(
				context.schoolId,
				input.classId,
				input.date,
				context.scope,
			),
		),
	),
	getReport: os.getReport.handler(async ({ input, context }) =>
		toSuccessResponse(
			await attendanceService.getReport(
				context.schoolId,
				input.studentId,
				context.scope,
			),
		),
	),
});
