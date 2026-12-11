import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Permission table for the Better Auth admin plugin. Add app resources here
 * and grant them per role below. Check a permission on the server with:
 *   auth.api.userHasPermission({ body: { userId, permissions: { student: ["create"] } } })
 *
 * The API's own role checks live on each router (requireRole, see
 * src/config/roles.ts); these entries describe the same rules for Better Auth.
 */
const statement = {
	...defaultStatements,
	school: ["create", "list", "update", "delete"],
	student: ["create", "list", "update", "delete"],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
	/** Signed up, no school yet: may only create one. */
	user: ac.newRole({ school: ["create"], user: [], session: [] }),
	student: ac.newRole({ user: [], session: [] }),
	teacher: ac.newRole({ student: ["list"], user: [], session: [] }),
	schoolAdmin: ac.newRole({
		school: ["list", "update"],
		student: ["create", "list", "update", "delete"],
		user: [],
		session: [],
	}),
	/** Platform operator: every school and user. */
	superAdmin: ac.newRole({
		school: ["create", "update", "delete", "list"],
		student: ["create", "update", "delete", "list"],
		...adminAc.statements,
	}),
};
