import "server-only";
import { implement } from "@orpc/server";
import type { Context } from "@/server/orpc/context";
import { requiredAuthMiddleware, requireRole } from "@/server/orpc/middleware";
import { rateLimit } from "@/server/rate-limit";
import { authContract } from "./auth.contract";
import { authService } from "./auth.module";

const os = implement(authContract).$context<Context>();
const authed = os.use(requiredAuthMiddleware);

// Per IP, and per email from that IP: slows password guessing without letting
// a stranger lock the owner out by failing logins for their email.
// If the IP is unknown (see server/utils/client-ip.ts), the only key left is
// the email. A strict limit there would let anyone lock a user out, so that
// fallback is loose: it still caps guessing at ~1 try every 6 seconds per
// account, but takes a flood to trip. Configure IP_ADDRESS_HEADERS or
// TRUSTED_PROXIES in production so the per-IP limits apply.
// Limits match Better Auth's rules in server/auth/index.ts.
const LOGIN_RULE = { window: 60, max: 10 };
const LOGIN_NO_IP_RULE = { window: 600, max: 100 };
const loginLimit = rateLimit<{ email: string }>(
	"login",
	LOGIN_RULE,
	(input, ip) =>
		ip
			? [`ip:${ip}`, `email-ip:${input.email}|${ip}`]
			: [{ key: `email:${input.email}`, rule: LOGIN_NO_IP_RULE }],
);
const signUpLimit = rateLimit("sign-up", { window: 600, max: 5 });
// Reset emails: per IP and per address, so nobody can flood an inbox.
const forgotPasswordLimit = rateLimit<{ email: string }>(
	"forgot-password",
	{ window: 600, max: 5 },
	(input, ip) => [ip && `ip:${ip}`, `email:${input.email}`],
);
// Token endpoints: per IP, to slow token guessing.
const tokenLimit = rateLimit("auth-token", { window: 600, max: 20 });
// Per account: limits guessing the current password with a stolen session.
const changePasswordLimit = rateLimit(
	"change-password",
	{ window: 600, max: 5 },
	(_, ip, ctx) => [ctx.user ? `user:${ctx.user.id}` : ip && `ip:${ip}`],
);
// Per account: one school profile is enough; stops scripted school creation.
const createSchoolLimit = rateLimit(
	"create-school",
	{ window: 600, max: 3 },
	(_, ip, ctx) => [ctx.user ? `user:${ctx.user.id}` : ip && `ip:${ip}`],
);

/** Authentication flows. Sessions live in an HTTP-only cookie (nextCookies). */
export const authRouter = os.router({
	login: os.login
		.use(loginLimit)
		.handler(({ input, context }) => authService.login(input, context.headers)),
	signUp: os.signUp
		.use(signUpLimit)
		.handler(({ input, context }) =>
			authService.signUp(input, context.headers),
		),
	// Only accounts without a school yet; a school admin can't create a second one.
	createSchoolProfile: authed.createSchoolProfile
		.use(requireRole("user"))
		.use(createSchoolLimit)
		.handler(({ input, context }) =>
			authService.createSchoolProfile(context.user.id, input),
		),
	me: os.me.handler(({ context }) => authService.me(context.headers)),
	resetPassword: os.resetPassword
		.use(tokenLimit)
		.handler(({ input }) =>
			authService.resetPassword(input.token, input.newPassword),
		),
	verifyEmail: os.verifyEmail
		.use(tokenLimit)
		.handler(({ input, context }) =>
			authService.verifyEmail(input.token, context.headers),
		),
	forgotPassword: os.forgotPassword
		.use(forgotPasswordLimit)
		.handler(({ input }) => authService.forgotPassword(input.email)),
	changePassword: authed.changePassword
		.use(changePasswordLimit)
		.handler(({ input, context }) =>
			authService.changePassword(input, context.headers),
		),
	logout: os.logout.handler(({ context }) =>
		authService.logout(context.headers),
	),
});
