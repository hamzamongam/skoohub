import "server-only";
import { navigation } from "next/cache";
import type { TUserRole } from "@/config/roles";
import { currentUserHasRole } from "../../domain/auth.functions";
import { AccessDenied } from "../components/AccessDenied";

/**
 * Server-side page guard: renders children only for the given roles,
 * otherwise an Access denied screen. Reads the session, so render it inside
 * <Suspense>. The API still checks roles itself (requireRole).
 *
 * The check waits for the navigation (`navigation()`): with Partial
 * Prefetching, a prefetched "Access denied" could otherwise be shown after the
 * user's session or role changes.
 *   <RoleGuard roles={SCHOOL_ADMIN_ROLES}><FeeCategoriesView /></RoleGuard>
 */
export async function RoleGuard({
	roles,
	children,
}: {
	roles: readonly TUserRole[];
	children: React.ReactNode;
}) {
	await navigation();
	if (!(await currentUserHasRole(roles))) return <AccessDenied />;
	return children;
}
