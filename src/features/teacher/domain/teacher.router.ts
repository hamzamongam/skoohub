import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES, STAFF_ROLES } from "@/config/roles";
import { inviteMessage } from "@/features/user/domain/user.service";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { teacherContract } from "./teacher.contract";
import { teacherService } from "./teacher.module";

// Staff see the list (e.g. to pick class teachers); school admins manage it.
const os = implement(teacherContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool);
const admin = os.use(requireRole(...SCHOOL_ADMIN_ROLES));

export const teacherRouter = os.router({
	list: admin.list.handler(async ({ context }) =>
		toSuccessResponse(await teacherService.list(context.schoolId)),
	),
	create: admin.create.handler(async ({ input, context }) => {
		const result = await teacherService.create(context.schoolId, input);
		return toSuccessResponse(
			result,
			inviteMessage("Teacher added", result).replace(
				"the Users page",
				"the Staff page",
			),
		);
	}),
	sendPasswordLink: admin.sendPasswordLink.handler(
		async ({ input, context }) => {
			const sent = await teacherService.sendPasswordLink(
				context.schoolId,
				input.id,
			);
			return toSuccessResponse(
				null,
				sent === "invitation" ? "Invitation sent" : "Password reset link sent",
			);
		},
	),
	rename: admin.rename.handler(async ({ input, context }) =>
		toSuccessResponse(
			await teacherService.rename(context.schoolId, input.id, input.name),
			"Name updated",
		),
	),
	setPassword: admin.setPassword.handler(async ({ input, context }) =>
		toSuccessResponse(
			await teacherService.setPassword(
				context.schoolId,
				input.id,
				input.password,
			),
			"Password changed. The teacher was signed out; share the new password with them.",
		),
	),
	setActive: admin.setActive.handler(async ({ input, context }) =>
		toSuccessResponse(
			await teacherService.setActive(
				context.schoolId,
				input.id,
				input.isActive,
			),
			input.isActive
				? "Teacher reactivated"
				: "Teacher deactivated and signed out",
		),
	),
});
