import "server-only";
import { ORPCError, os } from "@orpc/server";
import { hasRole, type TUserRole, toRole } from "@/config/roles";
import { auth } from "@/server/auth";
import type { Context } from "@/server/orpc/context";

/**
 * Requires a valid Better Auth session and adds `user` (with a normalized
 * `role`) and the user's `schoolId` (null when not linked yet) to the context.
 *   implement(FeatureContract).$context<Context>().use(requiredAuthMiddleware)
 */
export const requiredAuthMiddleware = os
	.$context<Context>()
	.middleware(async ({ context, next }) => {
		const session = await auth.api.getSession({ headers: context.headers });
		if (!session)
			throw new ORPCError("UNAUTHORIZED", { message: "Login required" });
		return next({
			context: {
				user: { ...session.user, role: toRole(session.user.role) },
				schoolId: session.user.schoolId ?? null,
			},
		});
	});

/**
 * Allows only the given roles. Use after requiredAuthMiddleware:
 *   .use(requiredAuthMiddleware).use(requireRole(...SCHOOL_ADMIN_ROLES))
 */
export const requireRole = (...allowed: TUserRole[]) =>
	os
		.$context<{ user: { role: TUserRole } }>()
		.middleware(async ({ context, next }) => {
			if (!hasRole(context.user.role, allowed))
				throw new ORPCError("FORBIDDEN", {
					message: "You don't have permission to do this",
				});
			return next();
		});

/**
 * Tenant scope: the caller must belong to a school. Narrows `schoolId` to a
 * string, so every school-scoped service receives it. Use after
 * requiredAuthMiddleware.
 */
export const requireSchool = os
	.$context<{ schoolId: string | null }>()
	.middleware(async ({ context, next }) => {
		if (!context.schoolId)
			throw new ORPCError("BAD_REQUEST", {
				message: "User not linked to a school",
			});
		return next({ context: { schoolId: context.schoolId } });
	});
