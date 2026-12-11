import { oc } from "@orpc/contract";
import { z } from "zod";
import {
	SuccessResponseSchema,
	SuccessResponseWithPaginationSchema,
} from "@/server/orpc/utils";
import {
	BanUserSchema,
	CreateUserResultSchema,
	CreateUserSchema,
	ManagedUserSchema,
	SetRoleSchema,
	UserFilterSchema,
	UserIdSchema,
	UserStatsSchema,
} from "./user.schema";

/** Platform user management (super admins only), across all schools. */
export const UserContract = oc.router({
	/** Lists users with search, role, status and school filters. */
	list: oc
		.input(UserFilterSchema)
		.output(SuccessResponseWithPaginationSchema(z.array(ManagedUserSchema))),
	/** Counts by role, banned and new sign-ups. */
	stats: oc.output(SuccessResponseSchema(UserStatsSchema)),
	/** Creates an account and emails the person an invitation. */
	create: oc
		.input(CreateUserSchema)
		.output(SuccessResponseSchema(CreateUserResultSchema)),
	/** Re-sends the invitation to a user who hasn't set a password yet. */
	resendInvite: oc.input(UserIdSchema).output(SuccessResponseSchema(z.null())),
	/** Changes a user's role and signs them out everywhere. */
	setRole: oc
		.input(SetRoleSchema)
		.output(SuccessResponseSchema(ManagedUserSchema)),
	/** Bans a user and signs them out everywhere. */
	ban: oc.input(BanUserSchema).output(SuccessResponseSchema(ManagedUserSchema)),
	/** Lifts a ban. */
	unban: oc
		.input(UserIdSchema)
		.output(SuccessResponseSchema(ManagedUserSchema)),
	/** Ends all of a user's sessions. */
	revokeSessions: oc
		.input(UserIdSchema)
		.output(SuccessResponseSchema(z.null())),
});
