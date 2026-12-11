import "server-only";
import { implement } from "@orpc/server";
import { PLATFORM_ROLES } from "@/config/roles";
import type { Context } from "@/server/orpc/context";
import { requiredAuthMiddleware, requireRole } from "@/server/orpc/middleware";
import {
	toSuccessResponse,
	toSuccessResponseWithPagination,
} from "@/server/orpc/utils";
import { UserContract } from "./user.contract";
import { userService } from "./user.module";
import { inviteMessage } from "./user.service";

// Super admins only; finer rules live in UserService (user.policy.ts).
const os = implement(UserContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...PLATFORM_ROLES));

export const userRouter = os.router({
	list: os.list.handler(async ({ input }) => {
		const { data, meta } = await userService.list(input);
		return toSuccessResponseWithPagination(data, meta);
	}),
	stats: os.stats.handler(async () =>
		toSuccessResponse(await userService.stats()),
	),
	create: os.create.handler(async ({ input, context }) => {
		const result = await userService.create(
			context.user,
			input,
			context.headers,
		);
		return toSuccessResponse(result, inviteMessage("User added", result));
	}),
	resendInvite: os.resendInvite.handler(async ({ input, context }) => {
		await userService.resendInvite(context.user, input.id);
		return toSuccessResponse(null, "Invitation sent");
	}),
	setRole: os.setRole.handler(async ({ input, context }) =>
		toSuccessResponse(
			await userService.setRole(context.user, input, context.headers),
			"Role updated. The user was signed out.",
		),
	),
	ban: os.ban.handler(async ({ input, context }) =>
		toSuccessResponse(
			await userService.ban(context.user, input, context.headers),
			"User banned and signed out",
		),
	),
	unban: os.unban.handler(async ({ input, context }) =>
		toSuccessResponse(
			await userService.unban(context.user, input.id, context.headers),
			"Ban lifted",
		),
	),
	revokeSessions: os.revokeSessions.handler(async ({ input, context }) => {
		await userService.revokeSessions(context.user, input.id, context.headers);
		return toSuccessResponse(null, "User signed out everywhere");
	}),
});
