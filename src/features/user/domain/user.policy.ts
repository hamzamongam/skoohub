import { SCHOOL_ROLES, type TUserRole } from "@/config/roles";

/**
 * Who may manage whom in user management. Pure functions, used by
 * UserService (enforcement) and the UI (which controls to show), so both
 * always agree. Better Auth also checks permissions (server/auth/permissions.ts).
 */
export type Actor = { id: string; role: TUserRole };
type Target = { id: string; role: TUserRole; schoolId?: string | null };

/** Only super admins manage users across the platform. */
export function canManageUsers(actor: Actor) {
	return actor.role === "superAdmin";
}

/**
 * Why `actor` may not ban, unban, sign out or re-role `target`, or null if
 * allowed. Nobody acts on their own account here (use Settings / Log out).
 */
export function manageDenialReason(
	actor: Actor,
	target: Target,
): string | null {
	if (!canManageUsers(actor)) return "Only super admins can manage users";
	if (actor.id === target.id) return "You can't change your own account here";
	return null;
}

export function canManageUser(actor: Actor, target: Target) {
	return manageDenialReason(actor, target) === null;
}

/** Why `target` can't be banned (on top of manageDenialReason), or null. */
export function banDenialReason(target: Target): string | null {
	if (target.role === "superAdmin")
		return "Super admins can't be banned. Change their role first.";
	return null;
}

/** Ban reason this app sets when a school deactivates a teacher. */
export const SCHOOL_DEACTIVATION_REASON = "Deactivated by school";

/** Why `target`'s ban can't be lifted here (on top of manageDenialReason), or null. */
export function unbanDenialReason(target: { banReason?: string | null }) {
	// Lifting it here would leave the teacher record inactive: the school
	// reactivates them on its Staff page, which clears this ban too.
	if (target.banReason === SCHOOL_DEACTIVATION_REASON)
		return "Their school deactivated them. The school can reactivate them on its Staff page.";
	return null;
}

/** Why `target` can't be given `role`, or null. */
export function roleDenialReason(target: Target, role: TUserRole) {
	if (SCHOOL_ROLES.includes(role) && !target.schoolId)
		return "This user isn't linked to a school, so they can't have a school role";
	// A school member moved to "user" or "superAdmin" would keep their schoolId
	// and get stuck at school setup, which refuses accounts that have a school.
	if (!SCHOOL_ROLES.includes(role) && target.schoolId)
		return "This user belongs to a school, so they need a school role";
	return null;
}

/** Why `target`'s invitation can't be resent, or null (on top of manageDenialReason). */
export function inviteDenialReason(target: { emailVerified: boolean | null }) {
	if (target.emailVerified) return "This user has already set up their account";
	return null;
}
