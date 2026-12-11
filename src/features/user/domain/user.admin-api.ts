import "server-only";
import type { TUserRole } from "@/config/roles";
import { auth } from "@/server/auth";
import { sendPasswordLink } from "@/server/auth/password-link";

/**
 * The Better Auth admin calls UserService needs. Passed in through the
 * constructor so tests can use a fake (see user.service.test.ts).
 * Each call checks the acting admin's permissions via `headers`.
 */
export interface UserAdminApi {
	/** Creates an account with an unusable random password; returns its id. */
	createUser(
		input: {
			name: string;
			email: string;
			role: TUserRole;
			schoolId?: string;
		},
		headers: Headers,
	): Promise<{ id: string }>;
	/**
	 * Emails a link to set a password. For an unverified account the email is
	 * an invitation (see sendResetPassword in server/auth).
	 */
	/**
	 * Emails a link to set a password (an invitation while unverified).
	 * Throws if the email can't be sent.
	 */
	sendInvite(userId: string): Promise<void>;
	setRole(userId: string, role: TUserRole, headers: Headers): Promise<void>;
	banUser(
		userId: string,
		options: { banReason?: string; banExpiresIn?: number },
		headers: Headers,
	): Promise<void>;
	unbanUser(userId: string, headers: Headers): Promise<void>;
	revokeSessions(userId: string, headers: Headers): Promise<void>;
}

export const betterAuthAdminApi: UserAdminApi = {
	async createUser({ name, email, role, schoolId }, headers) {
		const { user } = await auth.api.createUser({
			body: {
				name,
				email,
				// Nobody knows this password; the invitation sets a real one.
				password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
				role,
				data: schoolId ? { schoolId } : undefined,
			},
			headers,
		});
		return { id: user.id };
	},
	async sendInvite(userId) {
		await sendPasswordLink(userId);
	},
	async setRole(userId, role, headers) {
		await auth.api.setRole({ body: { userId, role }, headers });
	},
	async banUser(userId, options, headers) {
		// Better Auth also revokes the user's sessions.
		await auth.api.banUser({ body: { userId, ...options }, headers });
	},
	async unbanUser(userId, headers) {
		await auth.api.unbanUser({ body: { userId }, headers });
	},
	async revokeSessions(userId, headers) {
		await auth.api.revokeUserSessions({ body: { userId }, headers });
	},
};
