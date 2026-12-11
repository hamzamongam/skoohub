import "server-only";
import { implement } from "@orpc/server";
import { PLATFORM_ROLES } from "@/config/roles";
import { inviteMessage } from "@/features/user/domain/user.service";
import { NotFoundError } from "@/server/errors";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import {
	toSuccessResponse,
	toSuccessResponseWithPagination,
} from "@/server/orpc/utils";
import { schoolContract } from "./school.contract";
import { schoolService } from "./school.module";

const os = implement(schoolContract)
	.$context<Context>()
	.use(requiredAuthMiddleware);
const member = os.use(requireSchool);
const platform = os.use(requireRole(...PLATFORM_ROLES));

/**
 * School records. Members read their own school; platform operators (super
 * admins) create, list and edit every school.
 */
export const schoolRouter = os.router({
	// Schools also get created at sign-up (auth.createSchoolProfile).
	create: platform.create.handler(async ({ input, context }) => {
		const result = await schoolService.createWithAdmin(
			input,
			context.user,
			context.headers,
		);
		return toSuccessResponse(result, inviteMessage("School added", result));
	}),
	get: member.get.handler(async ({ input, context }) => {
		// Only the caller's own school; others are reported as not found
		if (input.id !== context.schoolId) {
			throw new NotFoundError(`School with ID "${input.id}" not found`);
		}
		return schoolService.getById(input.id);
	}),
	getCurrent: member.getCurrent.handler(({ context }) =>
		schoolService.getById(context.schoolId),
	),
	list: platform.list.handler(async ({ input }) => {
		const { data, meta } = await schoolService.list(input);
		return toSuccessResponseWithPagination(data, meta);
	}),
	stats: platform.stats.handler(async () =>
		toSuccessResponse(await schoolService.stats()),
	),
	getDetail: platform.getDetail.handler(async ({ input }) =>
		toSuccessResponse(await schoolService.getDetail(input.id)),
	),
	update: platform.update.handler(async ({ input, context }) =>
		toSuccessResponse(
			await schoolService.update(input, context.user.id),
			"School updated",
		),
	),
});
