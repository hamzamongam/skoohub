"use client";

import { NavMenu } from "@/components/layouts/dashboard-layout/NavMenu";
import { useAuth } from "../hooks/useAuth";

/** Sidebar menu filtered by the signed-in user's role. Suspends like useAuth. */
export function RoleNavMenu() {
	const { session } = useAuth();
	return <NavMenu role={session.user.role} />;
}
