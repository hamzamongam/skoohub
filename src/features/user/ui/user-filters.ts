import { UserRoleSchema } from "@/config/roles";
import { readListParams } from "@/lib/search-params";
import type { TUserFilter } from "../domain/user.schema";

export const USER_TABS = [
	{ value: "all", label: "All users" },
	{ value: "schoolAdmin", label: "School admins" },
	{ value: "teacher", label: "Teachers" },
	{ value: "student", label: "Students" },
	{ value: "user", label: "No school" },
	{ value: "superAdmin", label: "Super admins" },
	{ value: "banned", label: "Banned" },
] as const;

export const PAGE_SIZE = 10;

/**
 * URL params → API filter; shared by the server prefetch and the client hook,
 * so their query keys match. `schoolId` limits the list to one school.
 */
export function buildUserFilter(
	params: Pick<URLSearchParams, "get">,
	schoolId?: string,
): Partial<TUserFilter> {
	const { tab, search, page } = readListParams(params);
	const role = UserRoleSchema.safeParse(tab);
	return {
		page,
		limit: PAGE_SIZE,
		search: search || undefined,
		role: role.success ? role.data : undefined,
		status: tab === "banned" ? "banned" : undefined,
		schoolId,
	};
}
