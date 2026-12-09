import { implement, ORPCError } from "@orpc/server";
import type { Context } from "../../../server/orpc/context";
import { requiredAuthMiddleware } from "../../../server/orpc/middleware";
import { toSuccessResponse } from "../../../server/orpc/utils";
import { attendanceContract } from "../contract/attendance.contract";
import { AttendanceRepository } from "../repo/attendance.repo";
import { AttendanceService } from "../services/attendance.service";

const repo = new AttendanceRepository();
const service = new AttendanceService(repo);
const os = implement(attendanceContract).$context<Context>();

/** Attendance is tenant-scoped: the caller must belong to a school. */
function requireSchoolId(schoolId: string | null | undefined): string {
	if (!schoolId) {
		throw new ORPCError("BAD_REQUEST", { message: "User not linked to a school" });
	}
	return schoolId;
}

export const attendanceRouter = os.router({
	mark: os.mark
		.use(requiredAuthMiddleware)
		.handler(async ({ input, context }) => {
			return await service.mark(
				requireSchoolId(context.schoolId),
				input.classId,
				input.date,
				input.records,
			);
		}),
	get: os.get
		.use(requiredAuthMiddleware)
		.handler(async ({ input, context }) => {
			const result = await service.get(
				requireSchoolId(context.schoolId),
				input.classId,
				input.date,
			);
			return toSuccessResponse(result);
		}),
	getReport: os.getReport
		.use(requiredAuthMiddleware)
		.handler(async ({ input, context }) => {
			const result = await service.getReport(
				requireSchoolId(context.schoolId),
				input.studentId,
			);
			return toSuccessResponse(result);
		}),
});
