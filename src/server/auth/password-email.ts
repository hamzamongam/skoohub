import "server-only";
import { env } from "@/config/env";
import { sendInvitationEmail, sendResetPasswordEmail } from "@/server/mail";

interface LinkUser {
	email: string;
	name: string;
	emailVerified: boolean | null;
}

/**
 * Emails the link to set a password: an invitation while the account is
 * unverified, a password reset after. Shared by Better Auth's own reset flow
 * (server/auth/index.ts) and sendPasswordLink (server/auth/password-link.ts).
 */
export async function emailPasswordLink(user: LinkUser, token: string) {
	const url = `${env.BETTER_AUTH_URL}/auth/invite/accept?token=${encodeURIComponent(token)}`;
	if (!user.emailVerified)
		await sendInvitationEmail(user.email, url, user.name);
	else await sendResetPasswordEmail(user.email, url, user.name);
}
