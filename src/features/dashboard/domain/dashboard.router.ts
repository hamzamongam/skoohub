import "server-only";
import { implement } from "@orpc/server";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { dashboardContract } from "./dashboard.contract";
import { dashboardService } from "./dashboard.module";

const os = implement(dashboardContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireSchool);

/** Each role reads only its own overview. */
export const dashboardRouter = os.router({
	school: os
		.use(requireRole("schoolAdmin"))
		.school.handler(async ({ context }) =>
			toSuccessResponse(await dashboardService.school(context.schoolId)),
		),
	teacher: os
		.use(requireRole("teacher"))
		.teacher.handler(async ({ context }) =>
			toSuccessResponse(
				await dashboardService.teacher(context.user.id, context.schoolId),
			),
		),
	student: os
		.use(requireRole("student"))
		.student.handler(async ({ context }) =>
			toSuccessResponse(await dashboardService.student(context.user.id)),
		),
});
