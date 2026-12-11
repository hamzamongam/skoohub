import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES, STAFF_ROLES } from "@/config/roles";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { subjectContract } from "./subject.contract";
import { subjectService } from "./subject.module";

// Staff read subjects; school admins add, rename and delete them.
const os = implement(subjectContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool);
const admin = os.use(requireRole(...SCHOOL_ADMIN_ROLES));

export const subjectRouter = os.router({
	list: os.list.handler(async ({ context }) =>
		toSuccessResponse(await subjectService.list(context.schoolId)),
	),
	create: admin.create.handler(async ({ input, context }) =>
		toSuccessResponse(
			await subjectService.create(context.schoolId, input.name),
			"Subject added",
		),
	),
	update: admin.update.handler(async ({ input, context }) =>
		toSuccessResponse(
			await subjectService.update(context.schoolId, input.id, input.name),
			"Subject renamed",
		),
	),
	delete: admin.delete.handler(async ({ input, context }) => {
		await subjectService.delete(context.schoolId, input.id);
		return toSuccessResponse(null, "Subject deleted");
	}),
});
