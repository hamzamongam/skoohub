import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasRole, type TUserRole } from "@/config/roles";
import { auth } from "@/server/auth";
import type { AuthSession } from "./auth.schema";
import { toClientSession } from "./auth.session";

/**
 * Data-access helpers for the current session (Server Components only).
 * They read request headers, so render their results inside <Suspense>.
 */
export async function getSession(): Promise<AuthSession | null> {
	// Better Auth reads the clock (session expiry) and may refresh the session.
	// With Partial Prefetching, headers() can resolve while a prefetch is
	// prerendered, so stop the prerender here first; otherwise Next.js
	// reports "unstable value new Date() while prerendering" (Cache Components).
	await io();
	const session = await auth.api.getSession({ headers: await headers() });
	return session ? toClientSession(session.user) : null;
}

/** Returns the session or redirects to /login. */
export async function requireSession(): Promise<AuthSession> {
	const session = await getSession();
	if (!session) redirect("/login");
	return session;
}

/**
 * Session for the dashboard: also sends accounts that aren't ready for it to
 * the step they still need (create a school, finish onboarding).
 */
export async function requireDashboardSession(): Promise<AuthSession> {
	const session = await requireSession();
	const { role, onboardingStatus } = session.user;
	// A verified account with no school yet ("user" role) must set one up first
	if (role === "user") redirect("/link-school");
	if (role === "schoolAdmin" && onboardingStatus === "PENDING")
		redirect("/onboarding");
	return session;
}

/** True when the signed-in user has one of `roles`. */
export async function currentUserHasRole(roles: readonly TUserRole[]) {
	const session = await getSession();
	return Boolean(session && hasRole(session.user.role, roles));
}

/** Where a signed-in user belongs right now (used after login and on /). */
export function homePathFor(session: AuthSession): string {
	if (session.user.role === "user") return "/link-school";
	if (
		session.user.role === "schoolAdmin" &&
		session.user.onboardingStatus === "PENDING"
	)
		return "/onboarding";
	return "/dashboard";
}
