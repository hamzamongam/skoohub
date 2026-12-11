"use client";

import type { TUserRole } from "@/config/roles";
import { useHasRole } from "../hooks/useHasRole";

/**
 * Client-side: shows children only to the given roles (e.g. an admin-only
 * button). UI only; the API enforces permissions. Suspends until the session
 * resolves, so render it inside <Suspense>.
 */
export function RoleGate({
	roles,
	fallback = null,
	children,
}: {
	roles: readonly TUserRole[];
	fallback?: React.ReactNode;
	children: React.ReactNode;
}) {
	return useHasRole(roles) ? children : fallback;
}
