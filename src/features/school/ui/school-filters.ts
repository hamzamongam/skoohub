import { readListParams } from "@/lib/search-params";
import {
	OnboardingStatusSchema,
	type TSchoolFilter,
} from "../domain/school.schema";

export const SCHOOL_TABS = [
	{ value: "all", label: "All schools" },
	{ value: "COMPLETED", label: "Active" },
	{ value: "PENDING", label: "Onboarding" },
] as const;

export const PAGE_SIZE = 10;

/** URL params → API filter; shared by the server prefetch and the client hook. */
export function buildSchoolFilter(
	params: Pick<URLSearchParams, "get">,
): Partial<TSchoolFilter> {
	const { tab, search, page } = readListParams(params);
	const status = OnboardingStatusSchema.safeParse(tab);
	return {
		page,
		limit: PAGE_SIZE,
		search: search || undefined,
		status: status.success ? status.data : undefined,
	};
}
