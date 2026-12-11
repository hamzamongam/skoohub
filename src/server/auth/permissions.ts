import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Permissions for the Better Auth admin plugin, and nothing else.
 *
 * The app's own role rules are NOT here: they live in the oRPC routers
 * (requireRole, src/config/roles.ts), the teaching scope
 * (features/teacher/domain/teaching.policy.ts) and user.policy.ts.
 *
 * Better Auth checks this table only when an admin call carries a session:
 * the super admin's calls in features/user/domain/user.admin-api.ts. Server
 * calls without headers (creating teacher and student accounts) skip it, and
 * the admin HTTP routes are disabled (see ADMIN_HTTP_PATHS in ./index.ts).
 * So each role gets only what those calls need.
 */
export const ac = createAccessControl(defaultStatements);

export const roles = {
	user: ac.newRole({ user: [], session: [] }),
	student: ac.newRole({ user: [], session: [] }),
	teacher: ac.newRole({ user: [], session: [] }),
	schoolAdmin: ac.newRole({ user: [], session: [] }),
	/** Exactly what UserAdminApi calls: create, setRole, ban/unban, revokeSessions. */
	superAdmin: ac.newRole({
		user: ["create", "set-role", "ban"],
		session: ["revoke"],
	}),
};
