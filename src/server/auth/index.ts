import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, customSession } from "better-auth/plugins";
import type { UserRole } from "prisma/generated/enums";
import { prisma } from "@/db/prisma";
import {
	sendInvitationEmail,
	sendResetPasswordEmail,
	sendVerificationEmail,
} from "@/lib/mail";
import { ac, roles } from "./permissions";
import { tanstackStartCookie } from "./plugin/tanstack-start-cookies";

export const auth = betterAuth({
	emailVerification: {
		sendOnSignUp: true,
		// Re-send the link when an unverified user tries to log in
		sendOnSignIn: true,
		// Clicking the link logs the user in, so they can go straight to school setup
		autoSignInAfterVerification: true,
		async sendVerificationEmail({ user, token }) {
			// better-auth's own /api/auth routes aren't mounted, so link to our page,
			// which verifies the token through the auth.verifyEmail procedure
			const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
			const verifyUrl = `${baseUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;
			await sendVerificationEmail(user.email, verifyUrl, user.name);
		},
	},
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: true,

		async sendResetPassword({ user, token }) {
			// Construct custom invite URL
			const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
			const inviteUrl = `${baseUrl}/auth/invite/accept?token=${token}`;

			if (!user.emailVerified) {
				// New user flow (Invitation)
				await sendInvitationEmail(user.email, inviteUrl, user.name);
			} else {
				// Existing user flow (Password Reset)
				// We can reuse the same page but maybe the email content differs
				await sendResetPasswordEmail(user.email, inviteUrl, user.name);
			}
		},

		/**
		 * Hook triggered after password is successfully reset.
		 * We use this to verify the email address for new users who just set their password.
		 */
		async onPasswordReset({ user }) {
			if (!user.emailVerified) {
				await prisma.user.update({
					where: { id: user.id },
					data: { emailVerified: true },
				});
			}
		},
	},
	database: prismaAdapter(prisma, {
		provider: "postgresql",
	}),
	plugins: [
		admin({
			ac,
			roles,
			adminRoles: ["schoolAdmin", "superAdmin"],
			// New sign-ups get the least-privileged role; roles are only changed server-side
			defaultRole: "user",

			// defaultRole: 'admin'
			// roles: {
			//   sadmin: ''
			// }
		}),
		tanstackStartCookie(),
		customSession(async ({ user, session }) => {
			const dbUser = await prisma.user.findUnique({
				where: {
					id: user.id,
				},
				select: {
					schoolId: true,
					role: true,
					school: { select: { onboardingStatus: true } },
				},
			});
			return {
				user: {
					...user,
					onboardingStatus: dbUser?.school?.onboardingStatus ?? "PENDING",
					role: dbUser?.role as UserRole,
					schoolId: dbUser?.schoolId,
				},
				session,
			};
		}),
		// emailPassword(),
	],
	user: {
		additionalFields: {
			schoolId: {
				type: "string",
				required: false,
			},
			role: {
				type: ["schoolAdmin", "user", "teacher", "student", "superAdmin"],
				required: false,
				defaultValue: "user",
				// Never accept a role from client input (prevents self-assigning superAdmin at sign-up)
				input: false,
			},
		},
	},
});
