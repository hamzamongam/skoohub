"use client";

import { hasRole, type TUserRole } from "@/config/roles";
import { useAuth } from "./useAuth";

/** True when the signed-in user has one of `roles`. Suspends like useAuth. */
export function useHasRole(roles: readonly TUserRole[]) {
	const { session } = useAuth();
	return hasRole(session.user.role, roles);
}
