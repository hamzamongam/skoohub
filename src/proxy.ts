import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/** Pages that don't require a session. */
const PUBLIC_PATHS = [
	"/",
	"/login",
	"/register",
	"/forgot-password",
	"/coming-soon",
];
/** Path prefixes that don't require a session (links in emails). */
const PUBLIC_PREFIXES = ["/auth/"];

const isPublic = (pathname: string) =>
	PUBLIC_PATHS.includes(pathname) ||
	PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));

/**
 * Optimistic auth check: requests without a session cookie go to /login.
 * It only checks that the cookie exists; the real session check happens in
 * requireSession() (pages) and requiredAuthMiddleware (API).
 */
export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl;
	if (isPublic(pathname) || getSessionCookie(request)) {
		return NextResponse.next();
	}
	const loginUrl = new URL("/login", request.url);
	loginUrl.searchParams.set("redirect", pathname + search);
	return NextResponse.redirect(loginUrl);
}

export const config = {
	// Skip API routes, Next.js internals and files with an extension.
	matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
