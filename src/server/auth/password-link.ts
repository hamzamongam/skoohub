import "server-only";
import { generateId } from "@better-auth/core/utils/id";
import { auth } from "@/server/auth";
import { emailPasswordLink } from "@/server/auth/password-email";

/** How long an invitation or reset link works (Better Auth's default). */
const LINK_TTL_MS = 60 * 60 * 1000;

/**
 * Creates a reset token the way Better Auth's requestPasswordReset does and
 * emails it. Unlike requestPasswordReset, which runs the email in the
 * background and only logs failures, this throws when the email fails, so
 * admins aren't told an invitation went out when it didn't.
 */
export async function sendPasswordLink(userId: string) {
	const ctx = await auth.$context;
	const user = await ctx.internalAdapter.findUserById(userId);
	if (!user) throw new Error("User not found");
	const token = generateId(24);
	await ctx.internalAdapter.createVerificationValue({
		value: user.id,
		identifier: `reset-password:${token}`,
		expiresAt: new Date(Date.now() + LINK_TTL_MS),
	});
	await emailPasswordLink(user, token);
}
