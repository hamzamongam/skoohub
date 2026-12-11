"use client";

import { use } from "react";
import { AuthContext } from "../providers/auth.context";

/**
 * Current session and logout action. Suspends until the session resolves,
 * so render the caller inside <Suspense>. Must be under <AuthProvider>.
 */
export function useAuth() {
	const context = use(AuthContext);
	if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
	return {
		session: use(context.sessionPromise),
		handleLogout: context.handleLogout,
	};
}
