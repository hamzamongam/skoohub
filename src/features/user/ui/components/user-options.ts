import { ROLE_LABELS, ROLES, type TUserRole } from "@/config/roles";
import { CREATABLE_ROLES } from "../../domain/user.schema";

export const ROLE_OPTIONS = ROLES.map((role) => ({
	value: role,
	label: ROLE_LABELS[role],
}));

/**
 * Roles a super admin can switch a user to. Teachers and students are added
 * by their school, which also creates their profile.
 */
export const SETTABLE_ROLE_OPTIONS = CREATABLE_ROLES.map((role) => ({
	value: role,
	label: ROLE_LABELS[role],
}));

export const ROLE_STYLES: Record<TUserRole, string> = {
	user: "border-border text-muted-foreground",
	student:
		"border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
	teacher:
		"border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
	schoolAdmin: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
	superAdmin:
		"border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
};

export const BAN_DURATION_OPTIONS = [
	{ value: "permanent", label: "Permanent" },
	{ value: "1", label: "1 day" },
	{ value: "7", label: "7 days" },
	{ value: "30", label: "30 days" },
];
