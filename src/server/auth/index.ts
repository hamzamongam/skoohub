import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin, customSession } from "better-auth/plugins";
import { env } from "@/config/env";
import { toRole } from "@/config/roles";
import { prisma } from "@/db";
import { AuthRepository } from "@/server/auth/auth.repo";
import { emailPasswordLink } from "@/server/auth/password-email";
import { ac, roles } from "@/server/auth/permissions";
import { sendVerificationEmail } from "@/server/mail";
import { rateLimitEnabled } from "@/server/rate-limit";
import { ipAddressOptions } from "@/server/utils/client-ip";

const authRepository = new AuthRepository(prisma);

/**
 * Better Auth's admin HTTP routes. They check the caller's permissions but not
 * the target's role or school, so a school admin could act on another school's
 * users through them. Server-side auth.api.* calls are not affected.
 */
const ADMIN_HTTP_PATHS = [
	"/admin/ban-user",
	"/admin/create-user",
	"/admin/get-user",
	"/admin/has-permission",
	"/admin/impersonate-user",
	"/admin/list-user-sessions",
	"/admin/list-users",
	"/admin/remove-user",
	"/admin/revoke-user-session",
	"/admin/revoke-user-sessions",
	"/admin/set-role",
	"/admin/set-user-password",
	"/admin/stop-impersonating",
	"/admin/unban-user",
	"/admin/update-user",
];

/**
 * Better Auth's own HTTP routes for accounts, sign-in and passwords. The app
 * does all of these through oRPC procedures (auth, user, teacher, student),
 * which validate input (e.g. names without links or HTML) and apply our rate
 * limits, including a per-email limit when the client IP is unknown. Better
 * Auth's limiter skips requests without an IP, so these stay off.
 */
const ACCOUNT_HTTP_PATHS = [
	"/sign-up/email",
	"/sign-in/email",
	"/request-password-reset",
	"/reset-password",
	"/send-verification-email",
	"/verify-email",
	"/change-password",
	"/verify-password",
	"/update-user",
	"/update-session",
	"/change-email",
	"/delete-user",
	"/delete-user/callback",
];

export const auth = betterAuth({
	secret: env.BETTER_AUTH_SECRET,
	baseURL: env.BETTER_AUTH_URL,
	database: prismaAdapter(prisma, { provider: "postgresql" }),
	disabledPaths: [...ADMIN_HTTP_PATHS, ...ACCOUNT_HTTP_PATHS],
	advanced: { ipAddress: ipAddressOptions },
	// Limits for Better Auth's own HTTP routes (/api/auth/*). The oRPC auth
	// procedures call auth.api directly, which skips this, so they use
	// server/rate-limit with the same table and similar limits.
	rateLimit: {
		enabled: rateLimitEnabled,
		storage: "database",
		window: 60,
		max: 100,
		customRules: {
			"/sign-in/email": { window: 60, max: 10 },
			"/sign-up/email": { window: 600, max: 5 },
			"/change-password": { window: 600, max: 5 },
			"/request-password-reset": { window: 600, max: 5 },
		},
	},
	emailVerification: {
		sendOnSignUp: true,
		// Re-send the link when an unverified user tries to log in
		sendOnSignIn: true,
		// Clicking the link logs the user in, so they can go straight to school setup
		autoSignInAfterVerification: true,
		async sendVerificationEmail({ user, token }) {
			// Links point at our own page, which verifies the token through the
			// auth.verifyEmail procedure and then routes the user on.
			const verifyUrl = `${env.BETTER_AUTH_URL}/auth/verify-email?token=${encodeURIComponent(token)}`;
			await sendVerificationEmail(user.email, verifyUrl, user.name);
		},
	},
	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8,
		requireEmailVerification: true,
		// A reset ends every existing session (e.g. a stolen one)
		revokeSessionsOnPasswordReset: true,
		async sendResetPassword({ user, token }) {
			// Invitation while unverified, reset after (server/auth/password-link.ts).
			await emailPasswordLink(user, token);
		},
		/** Setting a password from an invitation also verifies the email address. */
		async onPasswordReset({ user }) {
			if (!user.emailVerified) await authRepository.markEmailVerified(user.id);
		},
	},
	user: {
		additionalFields: {
			schoolId: { type: "string", required: false, input: false },
			role: {
				type: ["schoolAdmin", "user", "teacher", "student", "superAdmin"],
				required: false,
				defaultValue: "user",
				// Never accept a role from client input (no self-assigned superAdmin at sign-up)
				input: false,
			},
		},
	},
	plugins: [
		// Roles, bans and user management (see server/auth/permissions.ts).
		admin({
			ac,
			roles,
			adminRoles: ["schoolAdmin", "superAdmin"],
			// New sign-ups get the least-privileged role; roles change server-side only
			defaultRole: "user",
		}),
		// Adds the school's onboarding status to every session.
		customSession(async ({ user, session }) => {
			const dbUser = await authRepository.findSessionDetails(user.id);
			return {
				user: {
					...user,
					role: toRole(dbUser?.role),
					schoolId: dbUser?.schoolId ?? null,
					onboardingStatus: dbUser?.school?.onboardingStatus ?? "PENDING",
				},
				session,
			};
		}),
		// Lets auth.api.* calls on the server (e.g. the oRPC auth router) set the
		// session cookie through next/headers. Must stay the last plugin.
		nextCookies(),
	],
});
