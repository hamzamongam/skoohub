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
import { classContract } from "./class.contract";
import { classService } from "./class.module";

// Staff read classes (a teacher only their own); only school admins change
// them. Always school-scoped.
const os = implement(classContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool);
const staff = os.use(withTeachingScope);
const admin = os.use(requireRole(...SCHOOL_ADMIN_ROLES));

export const classRouter = os.router({
	create: admin.create.handler(async ({ input, context }) =>
		toSuccessResponse(
			await classService.create(input, context.schoolId),
			"Class created successfully",
		),
	),
	update: admin.update.handler(async ({ input: { id, ...data }, context }) =>
		toSuccessResponse(await classService.update(id, data, context.schoolId)),
	),
	delete: admin.delete.handler(async ({ input, context }) =>
		toSuccessResponse(await classService.delete(input.id, context.schoolId)),
	),
	list: staff.list.handler(async ({ context }) =>
		toSuccessResponse(await classService.list(context.schoolId, context.scope)),
	),
	get: staff.get.handler(async ({ input, context }) =>
		toSuccessResponse(
			await classService.getById(input.id, context.schoolId, context.scope),
		),
	),
	listAssignments: staff.listAssignments.handler(async ({ input, context }) =>
		toSuccessResponse(
			await classService.listAssignments(
				input.classId,
				context.schoolId,
				context.scope,
			),
		),
	),
	assignSubject: admin.assignSubject.handler(async ({ input, context }) =>
		toSuccessResponse(
			await classService.assignSubject(input, context.schoolId),
			"Subject teacher saved",
		),
	),
	unassignSubject: admin.unassignSubject.handler(async ({ input, context }) =>
		toSuccessResponse(
			await classService.unassignSubject(input, context.schoolId),
			"Subject removed from the class",
		),
	),
});
