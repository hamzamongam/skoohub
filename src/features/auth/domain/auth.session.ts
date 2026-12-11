import { toRole } from "@/config/roles";
import type { AuthSession } from "./auth.schema";

/** The Better Auth user fields this app reads (custom fields included). */
interface RawSessionUser {
	id: string;
	name: string;
	email: string;
	image?: string | null;
	role?: unknown;
	schoolId?: string | null;
	onboardingStatus?: unknown;
}

/**
 * The session as the client may see it: user fields only. Never the raw
 * Better Auth session, whose token must stay in the HTTP-only cookie.
 */
export function toClientSession(user: RawSessionUser): AuthSession {
	return {
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image ?? null,
			role: toRole(user.role),
			schoolId: user.schoolId ?? null,
			onboardingStatus:
				user.onboardingStatus === "COMPLETED" ? "COMPLETED" : "PENDING",
		},
	};
}
