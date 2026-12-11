import "server-only";
import { auth } from "@/server/auth";
import { sendPasswordLink } from "@/server/auth/password-link";

/**
 * Account calls TeacherService needs. Made by the server itself (the router
 * already checked the caller is the school's admin), like student accounts.
 * Passed in through the constructor so tests can use a fake.
 */
export interface TeacherAccounts {
	/** Creates a teacher account with an unusable random password. */
	create(input: {
		name: string;
		email: string;
		schoolId: string;
	}): Promise<{ id: string }>;
	/**
	 * Emails a link to set a password (an invitation while unverified).
	 * Throws if the email can't be sent.
	 */
	sendInvite(userId: string): Promise<void>;
	/** Replaces the account's password (hashed the way Better Auth does). */
	setPassword(userId: string, password: string): Promise<void>;
}

export const betterAuthTeacherAccounts: TeacherAccounts = {
	async create({ name, email, schoolId }) {
		const { user } = await auth.api.createUser({
			body: {
				name,
				email,
				// Nobody knows this password; the invitation sets a real one.
				password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
				role: "teacher",
				data: { schoolId },
			},
		});
		return { id: user.id };
	},
	async setPassword(userId, password) {
		// Same as Better Auth's admin setUserPassword, which only platform
		// admins may call; the router already checked this school's admin.
		const ctx = await auth.$context;
		await ctx.internalAdapter.updatePassword(
			userId,
			await ctx.password.hash(password),
		);
	},
	async sendInvite(userId) {
		await sendPasswordLink(userId);
	},
};
